import { database } from "../db";

export type Payment = {
  _id: string;
  userId: string;
  customer: { name: string; email: string };
  order: { kind: string; item: string; preferred_days?: string; date?: string; time_wat?: string };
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

export async function recordPayment(payment: Payment, checkoutId: string, chargeId: string, amount: string, currency: string) {
  if (payment.checkoutId !== checkoutId || !/^\d+(\.\d+)?$/.test(amount) ||
      !Number.isFinite(Number(amount)) || Number(amount) <= 0 || !/^[A-Z]{3}$/.test(currency)) {
    throw new Error("Invalid Bachs payment details");
  }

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
}
