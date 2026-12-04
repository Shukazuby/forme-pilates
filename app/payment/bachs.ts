export function getBachsConfig() {
  const key = process.env.BACHS_API_KEY?.trim();
  if (key?.startsWith("sk_sandbox_")) return {
    key, base: "https://sandbox-api.bachs.io", checkoutHost: "sandbox-checkout.bachs.io",
  };
  if (key?.startsWith("sk_live_")) return {
    key, base: "https://api.bachs.io", checkoutHost: "checkout.bachs.io",
  };
  return null;
}

export async function bachsRequest(
  config: NonNullable<ReturnType<typeof getBachsConfig>>,
  path: string,
  options?: { payload: object; idempotencyKey: string },
) {
  const headers = new Headers({ Authorization: `Bearer ${config.key}`, Accept: "application/json" });
  if (options) {
    headers.set("Content-Type", "application/json");
    headers.set("Idempotency-Key", options.idempotencyKey);
  }
  return fetch(`${config.base}/v1${path}`, {
    method: options ? "POST" : "GET",
    headers,
    body: options && JSON.stringify(options.payload),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
}
