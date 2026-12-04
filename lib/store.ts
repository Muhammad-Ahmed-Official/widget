import { mkdir, readFile, writeFile } from "node:fs/promises";
import { brightside } from "@/sites/brightside";
import type { Site } from "@/sites/types";
import { redis, usesRedis } from "./redis";

const KEY = "chat:sites";
const SEEDED = "chat:seeded";

// Saves only if nobody else has saved since the editor was opened.
const SAVE = `local current = redis.call('HGET', KEYS[1], ARGV[1])
local revision = current and cjson.decode(current).revision or 0
if revision ~= tonumber(ARGV[2]) then return 0 end
redis.call('HSET', KEYS[1], ARGV[1], ARGV[3])
return 1`;

// Without Redis, chatbots are kept in a file. Push it to GitHub to update the online version.
async function readFileSites(): Promise<Record<string, Site>> {
  try {
    return JSON.parse(await readFile("data/sites.json", "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { [brightside.id]: brightside };
    throw error;
  }
}

async function writeFileSites(sites: Record<string, Site>) {
  await mkdir("data", { recursive: true });
  await writeFile("data/sites.json", JSON.stringify(sites, null, 2));
}

/** Adds the sample chatbot once, so it stays deleted if you delete it. */
async function seed() {
  if ((await redis("SET", SEEDED, "1", "NX")) !== "OK") return false;
  await redis("HSETNX", KEY, brightside.id, JSON.stringify(brightside));
  return true;
}

export async function getSite(id: string): Promise<Site | null> {
  if (!usesRedis()) {
    const sites = await readFileSites();
    return Object.hasOwn(sites, id) ? sites[id] : null;
  }
  const site = await redis<string | null>("HGET", KEY, id);
  if (site) return JSON.parse(site);
  return id === brightside.id && (await seed()) ? brightside : null;
}

export async function listSites(): Promise<Site[]> {
  if (!usesRedis()) return Object.values(await readFileSites());
  await seed();
  const sites = await redis<string[]>("HVALS", KEY);
  return sites.map((site): Site => JSON.parse(site)).sort((a, b) => a.name.localeCompare(b.name));
}

/** Returns the saved site, or null if someone else changed it first. Use revision 0 for a new site. */
export async function saveSite(site: Site): Promise<Site | null> {
  const next = { ...site, revision: site.revision + 1 };
  if (usesRedis()) {
    return (await redis("EVAL", SAVE, 1, KEY, site.id, site.revision, JSON.stringify(next))) === 1 ? next : null;
  }
  const sites = await readFileSites();
  if ((sites[site.id]?.revision ?? 0) !== site.revision) return null;
  await writeFileSites({ ...sites, [site.id]: next });
  return next;
}

export async function deleteSite(id: string) {
  if (usesRedis()) return void (await redis("HDEL", KEY, id));
  const sites = await readFileSites();
  delete sites[id];
  await writeFileSites(sites);
}
