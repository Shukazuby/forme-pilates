import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { database } from "./db";

export class RequestBodyError extends Error {
  constructor(readonly status: number) {
    super(status === 413 ? "Request is too large." : "Invalid request body.");
  }
}

export async function readBody(request: Request, limit: number) {
  if (Number(request.headers.get("content-length")) > limit) throw new RequestBodyError(413);
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        throw new RequestBodyError(413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

export async function readJson(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new RequestBodyError(415);
  }
  const body = await readBody(request, 8192);
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    throw new RequestBodyError(400);
  }
}

export function clientKey(request: Request) {
  const header = process.env.TRUSTED_CLIENT_IP_HEADER;
  const address = header ? request.headers.get(header)?.trim() : undefined;
  return address && isIP(address) ? address : "unknown";
}

export async function allowRequest(scope: string, key: string, limit: number, seconds: number) {
  const { db } = database();
  const counters = db.collection<{ _id: string; count: number; expiresAt: Date }>("rate_limits");
  await counters.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  const window = Math.floor(Date.now() / (seconds * 1000));
  const id = createHash("sha256").update(JSON.stringify([scope, key, window])).digest("hex");
  const result = await counters.findOneAndUpdate({ _id: id }, {
    $inc: { count: 1 },
    $setOnInsert: { expiresAt: new Date((window + 1) * seconds * 1000) },
  }, { upsert: true, returnDocument: "after" });
  return Boolean(result && result.count <= limit);
}

export function rateLimited() {
  return Response.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
}
