import { allowRequest, clientKey, rateLimited, readJson, RequestBodyError } from "../../request-security";
import { currentUser, hashToken } from "../../auth";
import { payments } from "../../payment/records";
import { maxBookingSessions, weekdays } from "../../checkout-details";
import { classes, memberships } from "../../content";
import { lagosToday, timetable, weekdayTimes, weekendTimes } from "../../schedule";
import { bachsRequest, getBachsConfig } from "../../payment/bachs";

function resolveSession(selection: unknown, now: number) {
  if (!selection || typeof selection !== "object") return null;
  const { date, slot } = selection as Record<string, unknown>;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      typeof slot !== "number" || !Number.isInteger(slot) || slot < 0 || slot >= weekdayTimes.length) return null;

  const selected = new Date(date);
  if (!Number.isFinite(selected.getTime()) || selected.toISOString().slice(0, 10) !== date ||
      selected.getTime() < lagosToday()) return null;

  const weekday = selected.getUTCDay();
  const time = (weekday === 0 || weekday === 6 ? weekendTimes : weekdayTimes)[slot];
  if (Date.parse(`${date}T${time}:00+01:00`) <= now) return null;

  const course = classes[timetable[(weekday + 6) % 7][slot]];
  return { price: course.price, session: { item: course.name, date, time_wat: time } };
}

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
  const selections = input.sessions === undefined ? [input] : input.sessions;
  if (!Array.isArray(selections) || !selections.length || selections.length > maxBookingSessions) return null;

  const now = Date.now();
  const booked = [];
  const seen = new Set<string>();
  let amount = 0;
  for (const selection of selections) {
    const resolved = resolveSession(selection, now);
    if (!resolved) return null;
    const key = `${resolved.session.date}T${resolved.session.time_wat}`;
    if (seen.has(key)) return null;
    seen.add(key);
    booked.push(resolved.session);
    amount += resolved.price;
  }
  booked.sort((a, b) => a.date.localeCompare(b.date) || a.time_wat.localeCompare(b.time_wat));
  if (booked.length === 1) return { amount, metadata: { kind: "booking", ...booked[0] } };
  return { amount, metadata: { kind: "booking", item: `${booked.length} Pilates classes` }, sessions: booked };
}

export async function POST(request: Request) {
  let input;
  try {
    input = await readJson(request);
  } catch (error) {
    if (error instanceof RequestBodyError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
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
  if (!order) return Response.json({ error: "Please review your plan or select available classes and times." }, { status: 400 });

  const config = getBachsConfig();
  const siteUrl = process.env.BACHS_SITE_URL ?? "";
  const site = URL.canParse(siteUrl) ? new URL(siteUrl) : null;
  if (!config) {
    return Response.json({ error: "Payments are currently unavailable." }, { status: 503 });
  }
  if (!site || !["http:", "https:"].includes(site.protocol) || site.username || site.password ||
      ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname)) {
    console.error("Set BACHS_SITE_URL to the public site or HTTPS tunnel URL to enable checkout.");
    return Response.json({ error: "Payments are currently unavailable." }, { status: 503 });
  }

  try {
    if (!await allowRequest("checkout-client", clientKey(request), 40, 300) ||
        !await allowRequest("checkout-account", user._id, 10, 300)) return rateLimited();
    const sandbox = config.key.startsWith("sk_sandbox_");
    const reference = `forme-${hashToken(`${user._id}:${sandbox}:${input.attempt}`)}`;
    const customer = { name: user.name, email: user.email };
    const amount = order.amount.toFixed(2);
    const savedOrder = order.sessions ? { ...order.metadata, sessions: order.sessions } : order.metadata;
    const payment = await payments().findOneAndUpdate({ _id: reference }, {
      $setOnInsert: {
        userId: user._id, customer, order: savedOrder, amount, currency: "NGN",
        sandbox, status: "pending", createdAt: new Date(),
      },
    }, { upsert: true, returnDocument: "after" });
    if (!payment || payment.status === "succeeded" || payment.amount !== amount ||
        JSON.stringify(payment.order) !== JSON.stringify(savedOrder)) {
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
  return Response.json({ error: "Could not open checkout. Please try again." }, { status: 502 });
}
