import { createHmac, timingSafeEqual } from "node:crypto";
import { getBachsConfig } from "../../../payment/bachs";
import { readBody, RequestBodyError } from "../../../request-security";
import { payments, recordPayment } from "../../../payment/records";

function validSignature(headers: Headers, body: Buffer, secret: string) {
  const v2 = headers.get("x-bachs-signature-v2");
  const fields = v2?.split(",").map(field => field.trim().split("="));
  const timestamp = fields
    ? fields.find(([key]) => key === "t")?.[1]
    : headers.get("x-bachs-timestamp");
  const signatures = fields
    ? fields.filter(([key]) => key === "v1").map(([, value]) => value)
    : [headers.get("x-bachs-signature")];

  if (!timestamp || !/^\d{1,12}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.`).update(body).digest();
  return signatures.some(signature => typeof signature === "string" && /^[a-f0-9]{64}$/i.test(signature) &&
    timingSafeEqual(expected, Buffer.from(signature, "hex")));
}

export async function POST(request: Request) {
  const secret = process.env.BACHS_WEBHOOK_SECRET?.trim();
  const config = getBachsConfig();
  if (!secret || !config) return new Response(null, { status: 503 });

  let body: Buffer;
  try {
    body = await readBody(request, 128 * 1024);
  } catch (error) {
    return new Response(null, { status: error instanceof RequestBodyError ? error.status : 400 });
  }
  if (!validSignature(request.headers, body, secret)) return new Response(null, { status: 400 });

  let event;
  try {
    event = JSON.parse(body.toString("utf8"));
  } catch {
    return new Response(null, { status: 400 });
  }

  const data = event?.data;
  if (event?.type !== "collection.succeeded" || data?.status !== "SUCCEEDED" ||
      typeof data.checkout_id !== "string" || typeof data.reference !== "string" ||
      typeof data.charge_id !== "string" || typeof data.amount !== "string" ||
      typeof data.currency !== "string") return new Response(null, { status: 204 });

  try {
    const payment = await payments().findOne({ _id: data.reference });
    if (!payment || payment.sandbox !== config.key.startsWith("sk_sandbox_")) return new Response(null, { status: 204 });
    if (!await recordPayment(payment, data.checkout_id, data.charge_id, data.amount, data.currency)) {
      console.error("Bachs webhook payment does not match the order", payment._id);
      return new Response(null, { status: 400 });
    }
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
