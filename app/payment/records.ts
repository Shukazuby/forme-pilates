import { database } from "../db";

export type BookedSession = { item: string; date: string; time_wat: string };

export type Payment = {
  _id: string;
  userId: string;
  customer: { name: string; email: string };
  order: { kind: string; item: string; preferred_days?: string; date?: string; time_wat?: string; sessions?: BookedSession[] };
  amount: string;
  currency: string;
  sandbox: boolean;
  status: "pending" | "succeeded";
  checkoutId?: string;
  createdAt: Date;
  chargeId?: string;
  paidAmount?: string;
  paidCurrency?: string;
  verifiedAt?: Date;
};

export function payments() {
  return database().db.collection<Payment>("payments");
}

export function matchesPaymentTotal(payment: Payment, amount: unknown, currency: unknown) {
  const decimal = (value: unknown) => typeof value === "string" && /^\d{1,20}(\.\d{1,2})?$/.test(value)
    ? BigInt(value.replace(/\..*$/, "")) * BigInt(100) + BigInt((value.split(".")[1] ?? "").padEnd(2, "0"))
    : null;
  const expected = decimal(payment.amount);
  return currency === payment.currency && expected !== null && expected > BigInt(0) && decimal(amount) === expected;
}

export async function recordPayment(payment: Payment, checkoutId: string, chargeId: string, amount: string, currency: string) {
  if (payment.checkoutId !== checkoutId || !matchesPaymentTotal(payment, amount, currency)) return false;

  const { client, db } = database();
  const details = { chargeId, paidAmount: amount, paidCurrency: currency, status: "succeeded" as const, verifiedAt: new Date() };
  await client.withSession(session => session.withTransaction(async () => {
    const updated = await db.collection<Payment>("payments").updateOne(
      { _id: payment._id, checkoutId, status: "pending" },
      { $set: details },
      { session },
    );
    if (updated.modifiedCount) {
      await db.collection<Payment>("transactions").insertOne({ ...payment, ...details }, { session });
    }
  }));
  return true;
}
