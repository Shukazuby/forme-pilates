import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { bachsRequest, getBachsConfig } from "./bachs";
import { currentUser } from "../auth";
import { payments, recordPayment } from "./records";
import styles from "./payment.module.css";

export const metadata: Metadata = {
  title: "Payment status | FORMÉ Pilates",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Query = Promise<Record<string, string | string[] | undefined>>;
type PaymentResult =
  | { status: "unavailable" | "pending" | "expired" | "cancelled" | "signed-out" }
  | { status: "paid"; amount: string | null; item: string | null; sandbox: boolean };

function formatAmount(amount: unknown, currency: unknown) {
  if (typeof amount !== "string" || !/^\d+(\.\d+)?$/.test(amount) ||
      !Number.isFinite(Number(amount)) || typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) return null;
  return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(Number(amount));
}

async function getPayment(id: string): Promise<PaymentResult> {
  const config = getBachsConfig();
  if (!config) return { status: "unavailable" };

  try {
    const user = await currentUser();
    if (!user) return { status: "signed-out" };

    const sandbox = config.key.startsWith("sk_sandbox_");
    const payment = await payments().findOne({ userId: user._id, checkoutId: id, sandbox });
    if (!payment) return { status: "unavailable" };

    if (payment.status === "succeeded") {
      return { status: "paid", amount: formatAmount(payment.paidAmount, payment.paidCurrency), item: payment.order.item, sandbox };
    }

    const response = await bachsRequest(config, `/checkout-sessions/${encodeURIComponent(id)}`);
    if (!response.ok) return { status: "unavailable" };
    const session = await response.json();
    if (session.checkout_id !== id || session.reference !== payment._id) return { status: "unavailable" };

    const charge = session.charge;
    if (session.payment_status === "succeeded" && charge?.status === "succeeded" &&
        typeof charge.payment_id === "string" && typeof charge.amount === "string" && typeof charge.currency === "string") {
      await recordPayment(payment, id, charge.payment_id, charge.amount, charge.currency);
      return { status: "paid", amount: formatAmount(charge.amount, charge.currency), item: payment.order.item, sandbox };
    }
    if (session.status === "expired" || session.status === "cancelled") return { status: session.status };
    return { status: "pending" };
  } catch {
    return { status: "unavailable" };
  }
}

async function PaymentStatus({ searchParams }: { searchParams: Query }) {
  await connection();
  const { checkout_id: id, cancelled } = await searchParams;
  if (cancelled === "1") return <h1>Checkout closed</h1>;
  if (typeof id !== "string" || !/^chk_[a-zA-Z0-9_-]{1,128}$/.test(id)) return <h1>Checkout reference missing</h1>;

  const payment = await getPayment(id);
  if (payment.status === "paid") return <>
    <span className={styles.check} aria-hidden="true">✓</span>
    <h1>{payment.sandbox ? "Test payment successful" : "Payment successful"}</h1>
    <p className={styles.intro}>Bachs confirmed your {payment.sandbox ? "sandbox payment" : "payment"}. Keep this receipt for your records.</p>
    <dl className={styles.receipt}>
      {payment.item && <div><dt>Purchase</dt><dd>{payment.item}</dd></div>}
      {payment.amount && <div><dt>Amount paid</dt><dd>{payment.amount}</dd></div>}
      <div><dt>Checkout reference</dt><dd>{id}</dd></div>
    </dl>
  </>;
  if (payment.status === "signed-out") return <h1>Sign in to view your receipt</h1>;
  if (payment.status === "expired" || payment.status === "cancelled") return <h1>Checkout {payment.status}</h1>;

  return <>
    <h1>{payment.status === "pending" ? "Payment pending" : "Payment status unavailable"}</h1>
    <p className={styles.intro}>Reload this page to check again before starting another payment.</p>
    <dl className={styles.receipt}>
      <div><dt>Checkout reference</dt><dd>{id}</dd></div>
    </dl>
  </>;
}

export default function PaymentPage({ searchParams }: { searchParams: Query }) {
  return <main className={styles.page}>
    <section className={styles.card}>
      <p className="eyebrow">FORMÉ Pilates · Bachs</p>
      <Suspense fallback={<h1>Checking payment…</h1>}>
        <PaymentStatus searchParams={searchParams} />
      </Suspense>
      <Link className="button dark" href="/">Return to FORMÉ</Link>
    </section>
  </main>;
}
