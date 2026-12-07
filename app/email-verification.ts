import { randomBytes, randomInt } from "node:crypto";
import type { Collection } from "mongodb";
import { hashToken, type Account } from "./auth";

export function verificationEmailConfig() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.AUTH_EMAIL_FROM?.trim();
  return key && from ? { key, from } : null;
}

export async function sendVerification(users: Collection<Account>, account: Account, config: NonNullable<ReturnType<typeof verificationEmailConfig>>) {
  return sendVerificationCode(account.email, config, async verification => {
    const result = await users.updateOne({ _id: account._id, verifiedAt: { $exists: false } }, {
      $set: { verification },
    });
    if (!result.matchedCount) throw new Error("Verification already completed");
  });
}

export async function sendVerificationCode(
  email: string,
  config: NonNullable<ReturnType<typeof verificationEmailConfig>>,
  save: (verification: NonNullable<Account["verification"]>) => Promise<void>,
) {
  const ticket = randomBytes(32).toString("hex");
  const code = randomInt(100_000_000).toString().padStart(8, "0");
  await save({
    ticketHash: hashToken(ticket),
    codeHash: hashToken(`${ticket}:${code}`),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: config.from, to: [email], subject: "Your FORMÉ verification code",
      text: `Your FORMÉ verification code is ${code}. Enter it in the checkout window within 10 minutes.`,
    }),
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!response.ok) {
    console.error("Resend rejected the verification email", { status: response.status });
    throw new Error("Verification email could not be sent");
  }
  return ticket;
}
