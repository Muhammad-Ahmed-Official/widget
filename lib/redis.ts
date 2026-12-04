// Redis is switched off for now: chatbots are read from data/sites.json. Change this to true to use it again.
const REDIS_ON: boolean = false;

// Upstash and Vercel use different names for the same two settings.
const url = () => process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

export const usesRedis = () => REDIS_ON && Boolean(url() && token());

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
