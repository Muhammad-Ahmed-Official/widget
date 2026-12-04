import { redis, usesRedis } from "./redis";

const COUNT = `local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return count`;

const local = new Map<string, { count: number; resetAt: number }>();

export async function isRateLimited(headers: Headers, name: string, limit: number, seconds: number) {
  const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const key = `chat:limit:${name}:${ip}`;
  if (usesRedis()) return (await redis<number>("EVAL", COUNT, 1, key, seconds)) > limit;

  const now = Date.now();
  const hit = local.get(key);
  if (hit && hit.resetAt > now) return ++hit.count > limit;
  local.set(key, { count: 1, resetAt: now + seconds * 1000 });
  return false;
}
