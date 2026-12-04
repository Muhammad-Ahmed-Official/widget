// Upstash and Vercel use different names for the same two settings.
const url = () => process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

/** False on your own computer when no database is set up. Always true in production. */
export function usesRedis() {
  if (url() && token()) return true;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Connect an Upstash Redis database before running in production. See README.md.");
  }
  return false;
}

export async function redis<T>(...command: (string | number)[]): Promise<T> {
  const response = await fetch(url()!, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.json();
  if (!response.ok || body.error) throw new Error(`Redis ${command[0]} failed: ${body.error ?? response.status}`);
  return body.result;
}
