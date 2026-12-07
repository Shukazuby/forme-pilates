import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { database } from "./db";

const cookieName = "forme_session";
const sessionSeconds = 60 * 60 * 12;
const passwordVersion = "scrypt-v2";
const passwordOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 48 * 1024 * 1024 };

function deriveKey(password: string, salt: string, legacy = false) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, legacy ? {} : passwordOptions, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export type Account = { _id: string; email: string; name: string; passwordHash: string; verifiedAt?: Date; verification?: { ticketHash: string; codeHash: string; expiresAt: Date } };

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await deriveKey(password, salt);
  return `${passwordVersion}:${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, account: Account | null) {
  const hash = account?.passwordHash ?? `${passwordVersion}:${"0".repeat(32)}:${"0".repeat(128)}`;
  const parts = hash.split(":");
  const legacy = parts.length === 2;
  const [salt, digest] = legacy ? parts : parts.slice(1);
  if ((!legacy && parts[0] !== passwordVersion) || !/^[a-f0-9]{32}$/.test(salt) ||
      !/^[a-f0-9]{128}$/.test(digest)) return { valid: false, upgrade: false };
  const key = await deriveKey(password, salt, legacy);
  const valid = timingSafeEqual(key, Buffer.from(digest, "hex")) && account !== null;
  return { valid, upgrade: valid && legacy };
}

export async function currentUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { db } = database();
  return db.collection<{ _id: string; userId: string; expiresAt: Date; verifiedSession: boolean }>("sessions")
    .findOne({ _id: hashToken(token), verifiedSession: true, expiresAt: { $gt: new Date() } })
    .then(session => session && db.collection<Account>("users").findOne({ _id: session.userId, verifiedAt: { $type: "date" } }, {
      projection: { passwordHash: 0, verification: 0 },
    }));
}

export async function startSession(userId: string, secure: boolean) {
  const token = randomBytes(32).toString("hex");
  const { db } = database();
  const sessions = db.collection<{ _id: string; userId: string; expiresAt: Date; verifiedSession: boolean }>("sessions");
  await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await sessions.insertOne({
    _id: hashToken(token), userId, verifiedSession: true, expiresAt: new Date(Date.now() + sessionSeconds * 1000),
  });
  const cookieStore = await cookies();
  await revokeSession();
  cookieStore.set(cookieName, token, {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: sessionSeconds,
  });
}


export async function revokeSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    await database().db.collection<{ _id: string }>("sessions").deleteOne({ _id: hashToken(token) });
  }
  cookieStore.delete(cookieName);
}
