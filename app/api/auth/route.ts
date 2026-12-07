import { MongoServerError } from "mongodb";
import { currentUser, hashPassword, hashToken, revokeSession, startSession, verifyPassword, type Account } from "../../auth";
import { database } from "../../db";
import { sendVerification, sendVerificationCode, verificationEmailConfig } from "../../email-verification";
import { allowRequest, clientKey, rateLimited, readJson, RequestBodyError } from "../../request-security";

type PendingSignup = {
  _id: string;
  userId: string;
  name: string;
  passwordHash: string;
  codeHash: string;
  expiresAt: Date;
};

export async function GET() {
  return Response.json({ signedIn: Boolean(await currentUser()) }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  let input;
  try {
    input = await readJson(request);
  } catch (error) {
    if (error instanceof RequestBodyError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const secure = new URL(request.url).protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";
  if (input?.mode === "logout") {
    try {
      await revokeSession();
      return Response.json({ ok: true });
    } catch {
      return Response.json({ error: "Could not sign out. Please try again." }, { status: 503 });
    }
  }

  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const password = input?.password;
  const signup = input?.mode === "signup";
  const verify = input?.mode === "verify";
  const { ticket, code } = input ?? {};
  if ((!signup && !verify && input?.mode !== "login") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 ||
      (verify ? typeof ticket !== "string" || !/^[a-f0-9]{64}$/.test(ticket) || typeof code !== "string" || !/^\d{8}$/.test(code)
        : typeof password !== "string" || password.length < 1 || password.length > 128) ||
      (signup && (!name || name.length > 120 || password.length < 8))) {
    return Response.json({ error: verify ? "Enter the eight-digit verification code." : signup ? "Enter your name, a valid email, and a password of at least 8 characters." : "Enter a valid email and password." }, { status: 400 });
  }

  try {
    const client = clientKey(request);
    if (!await allowRequest("auth-client", client, 30, 300) ||
        !await allowRequest(verify ? "verify-account" : "auth-account", email, 10, 900)) return rateLimited();

    const { db } = database();
    const users = db.collection<Account>("users");
    const pendingSignups = db.collection<PendingSignup>("pending_signups");
    const userId = hashToken(email);

    if (verify) {
      const ticketHash = hashToken(ticket);
      const codeHash = hashToken(`${ticket}:${code}`);
      const now = new Date();
      const pending = await pendingSignups.findOne({ _id: ticketHash, userId, codeHash, expiresAt: { $gt: now } });
      if (pending) {
        const result = await users.updateOne({ _id: userId }, {
          $setOnInsert: { email, name: pending.name, passwordHash: pending.passwordHash, verifiedAt: now },
        }, { upsert: true });
        if (!result.upsertedCount) {
          return Response.json({ error: "An account already exists. Sign in to continue." }, { status: 409 });
        }
      } else {
        const result = await users.updateOne({
          _id: userId,
          verifiedAt: { $exists: false },
          "verification.ticketHash": ticketHash,
          "verification.codeHash": codeHash,
          "verification.expiresAt": { $gt: now },
        }, { $set: { verifiedAt: now }, $unset: { verification: "" } });
        if (!result.modifiedCount) return Response.json({ error: "The code is invalid or expired. Request another code and try again." }, { status: 400 });
      }
    } else if (signup) {
      const config = verificationEmailConfig();
      if (!config) return Response.json({ error: "Email verification is currently unavailable." }, { status: 503 });
      if (await users.findOne({ _id: userId }, { projection: { _id: 1 } })) {
        return Response.json({ error: "Unable to create this account. Try signing in." }, { status: 409 });
      }
      if (!await allowRequest("verification-email", email, 3, 900)) return rateLimited();
      const passwordHash = await hashPassword(password);
      await pendingSignups.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      const verificationTicket = await sendVerificationCode(email, config, async ({ ticketHash, codeHash, expiresAt }) => {
        await pendingSignups.insertOne({ _id: ticketHash, userId, name, passwordHash, codeHash, expiresAt });
      });
      return Response.json({ verificationRequired: true, ticket: verificationTicket }, { status: 202 });
    } else {
      const account = await users.findOne({ _id: userId });
      const result = await verifyPassword(password, account);
      if (!account || !result.valid) return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
      if (result.upgrade) {
        await users.updateOne({ _id: userId, passwordHash: account.passwordHash }, {
          $set: { passwordHash: await hashPassword(password) },
        });
      }
      if (!account.verifiedAt) {
        const config = verificationEmailConfig();
        if (!config) return Response.json({ error: "Email verification is currently unavailable." }, { status: 503 });
        if (!await allowRequest("verification-email", email, 3, 900)) return rateLimited();
        return Response.json({ verificationRequired: true, ticket: await sendVerification(users, account, config) }, { status: 202 });
      }
    }

    await startSession(userId, secure);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Checkout authentication unavailable", {
      type: error instanceof Error ? error.name : "UnknownError",
      mongoCode: error instanceof MongoServerError ? error.code : undefined,
    });
    return Response.json({ error: "Accounts are currently unavailable." }, { status: 503 });
  }
}
