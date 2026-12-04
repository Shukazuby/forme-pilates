import { MongoServerError } from "mongodb";
import { hashPassword, hashToken, startSession, verifyPassword, type Account } from "../../auth";
import { database } from "../../db";

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "Expected JSON." }, { status: 415 });
  }
  const input = await request.json().catch(() => null);
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const password = input?.password;
  const signup = input?.mode === "signup";
  if ((!signup && input?.mode !== "login") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 || typeof password !== "string" || password.length < 1 || password.length > 128 ||
      (signup && (!name || name.length > 120 || password.length < 8))) {
    return Response.json({ error: signup ? "Enter your name, a valid email, and a password of at least 8 characters." : "Enter a valid email and password." }, { status: 400 });
  }

  try {
    const { db } = database();
    const limits = db.collection<{ _id: string; count: number; expiresAt: Date }>("auth_attempts");
    const windowMs = 15 * 60 * 1000;
    const window = Math.floor(Date.now() / windowMs);
    await limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    const attempts = await limits.findOneAndUpdate({ _id: hashToken(`${email}:${window}`) }, {
      $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowMs) },
    }, { upsert: true, returnDocument: "after" });
    if (attempts && attempts.count > 10) {
      return Response.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
    }

    const users = db.collection<Account>("users");
    const userId = hashToken(email);
    if (signup) {
      await users.insertOne({ _id: userId, email, name, passwordHash: await hashPassword(password) });
    } else if (!await verifyPassword(password, await users.findOne({ _id: userId }))) {
      return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    const secure = new URL(request.url).protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";
    await startSession(userId, secure);
    return Response.json({ ok: true });
  } catch (error) {
    if (signup && error instanceof MongoServerError && error.code === 11000) {
      return Response.json({ error: "Unable to create this account. Try signing in." }, { status: 409 });
    }
    console.error("Checkout authentication unavailable", {
      type: error instanceof Error ? error.name : "UnknownError",
      mongoCode: error instanceof MongoServerError ? error.code : undefined,
    });
    return Response.json({ error: "Accounts are currently unavailable." }, { status: 503 });
  }
}
