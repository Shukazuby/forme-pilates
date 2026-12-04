import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { database } from "./db";

const deriveKey = promisify(scrypt);
const cookieName = "forme_session";
const sessionSeconds = 60 * 60 * 24 * 7;

export type Account = { _id: string; email: string; name: string; passwordHash: string };

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  const key = await deriveKey(password, salt, 64) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, account: Account | null) {
  const hash = account?.passwordHash ?? `${"0".repeat(32)}:${"0".repeat(128)}`;
  const candidate = await hashPassword(password, hash.split(":")[0]);
  const expected = Buffer.from(hash);
  return expected.length === candidate.length && timingSafeEqual(expected, Buffer.from(candidate)) && account !== null;
}

export async function currentUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { db } = database();
  return db.collection<{ _id: string; userId: string; expiresAt: Date }>("sessions")
    .findOne({ _id: hashToken(token), expiresAt: { $gt: new Date() } })
    .then(session => session && db.collection<Account>("users").findOne({ _id: session.userId }, {
      projection: { passwordHash: 0 },
    }));
}

export async function startSession(userId: string, secure: boolean) {
  const token = randomBytes(32).toString("hex");
  const { db } = database();
  const sessions = db.collection<{ _id: string; userId: string; expiresAt: Date }>("sessions");
  await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await sessions.insertOne({
    _id: hashToken(token), userId, expiresAt: new Date(Date.now() + sessionSeconds * 1000),
  });
  (await cookies()).set(cookieName, token, {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: sessionSeconds,
  });
}
