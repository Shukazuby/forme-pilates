import { currentUser, hashToken } from "../../auth";
import { payments } from "../../payment/records";
import { weekdays } from "../../checkout-details";
import { classes, memberships } from "../../content";
import { lagosToday, timetable, weekdayTimes, weekendTimes } from "../../schedule";
import { bachsRequest, getBachsConfig } from "../../payment/bachs";

function resolveOrder(input: Record<string, unknown>) {
  if (input.kind === "membership") {
    const { plan, preferredDays } = input;
    if (typeof plan !== "number" || !Number.isInteger(plan) || plan < 0 || plan >= memberships.length ||
        !Array.isArray(preferredDays) || preferredDays.length < 1 || preferredDays.length > weekdays.length ||
        !preferredDays.every(day => weekdays.includes(day))) return null;

    const [item, amount] = memberships[plan];
    return {
      amount,
      metadata: {
        kind: "membership", item, preferred_days: weekdays.filter(day => preferredDays.includes(day)).join(", "),
      },
    };
  }

  if (input.kind !== "booking") return null;
  const { date, slot } = input;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      typeof slot !== "number" || !Number.isInteger(slot) || slot < 0 || slot > 2) return null;

  const selected = new Date(date);
  if (!Number.isFinite(selected.getTime()) || selected.toISOString().slice(0, 10) !== date ||
      selected.getTime() < lagosToday()) return null;

  const weekday = selected.getUTCDay();
  const time = (weekday === 0 || weekday === 6 ? weekendTimes : weekdayTimes)[slot];
  if (Date.parse(`${date}T${time}:00+01:00`) <= Date.now()) return null;

  const course = classes[timetable[(weekday + 6) % 7][slot]];
  return { amount: course.price, metadata: { kind: "booking", item: course.name, date, time_wat: time } };
}

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  if (typeof input?.attempt !== "string" || !/^[a-f0-9-]{36}$/.test(input.attempt)) {
    return Response.json({ error: "Invalid checkout request." }, { status: 400 });
  }

  let user;
  try {
    user = await currentUser();
  } catch {
    return Response.json({ error: "Accounts are currently unavailable." }, { status: 503 });
  }
  if (!user) return Response.json({ error: "Sign in to continue to checkout." }, { status: 401 });

  const order = resolveOrder(input);
  if (!order) return Response.json({ error: "Please review your plan or select an available session." }, { status: 400 });

  const config = getBachsConfig();
  const siteUrl = process.env.BACHS_SITE_URL ?? "";
  const site = URL.canParse(siteUrl) ? new URL(siteUrl) : null;
  if (!config) {
    return Response.json({ error: "Payments are currently unavailable." }, { status: 503 });
  }
  if (!site || !["http:", "https:"].includes(site.protocol) || site.username || site.password ||
      ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname)) {
    console.error("Bachs checkout requires a public BACHS_SITE_URL.");
    const error = process.env.NODE_ENV === "development"
      ? "Set BACHS_SITE_URL to your public site or HTTPS tunnel URL to open Bachs checkout."
      : "Payments are currently unavailable.";
    return Response.json({ error }, { status: 503 });
  }

  try {
    const sandbox = config.key.startsWith("sk_sandbox_");
    const reference = `forme-${hashToken(`${user._id}:${sandbox}:${input.attempt}`)}`;
    const customer = { name: user.name, email: user.email };
    const amount = order.amount.toFixed(2);
    const payment = await payments().findOneAndUpdate({ _id: reference }, {
      $setOnInsert: {
        userId: user._id, customer, order: order.metadata, amount, currency: "NGN",
        sandbox, status: "pending", createdAt: new Date(),
      },
    }, { upsert: true, returnDocument: "after" });
    if (!payment || payment.status === "succeeded" || payment.amount !== amount ||
        JSON.stringify(payment.order) !== JSON.stringify(order.metadata)) {
      return Response.json({ error: "This checkout attempt has already been used." }, { status: 409 });
    }
    const response = await bachsRequest(config, "/checkout-sessions", {
      idempotencyKey: reference,
      payload: {
        pricing: { currency: "NGN", amount },
        customer: payment.customer,
        reference,
        metadata: order.metadata,
        success_url: new URL("/payment", site).href,
        cancel_url: new URL("/payment?cancelled=1", site).href,
      },
    });
    if (response.ok) {
      const session = await response.json();
      const url = new URL(session.checkout_url);
      if (url.protocol === "https:" && url.host === config.checkoutHost &&
          typeof session.checkout_id === "string" && /^chk_[a-zA-Z0-9_-]{1,128}$/.test(session.checkout_id)) {
        await payments().updateOne({ _id: reference }, { $set: { checkoutId: session.checkout_id } });
        return Response.json({ url: url.href });
      }
    } else {
      console.error("Bachs checkout request failed", response.status);
    }
  } catch {
    console.error("Bachs checkout could not be opened");
  }
  return Response.json({ error: "Could not open Bachs checkout. Please try again." }, { status: 502 });
}
