import { isAllowedOrigin } from "./origin.ts";
import { isPreview } from "./settings";
import { getSite } from "./store";
import { SITE_ID } from "./validate.ts";

type Context = { params: Promise<{ site: string }> };

/** Looks up the site in the URL and checks that the calling website may use it. */
export async function openRequest(request: Request, { params }: Context) {
  const { site: id } = await params;
  const site = SITE_ID.test(id) ? await getSite(id) : null;
  if (!site) return { error: Response.json({ error: "Unknown site" }, { status: 404 }) };

  const headers: Record<string, string> = { Vary: "Origin" };
  const origin = request.headers.get("origin");
  // Browsers leave Origin out of same-site GET requests.
  if (origin || request.method !== "GET") {
    const dev = process.env.NODE_ENV !== "production";
    if (!origin || !isAllowedOrigin(origin, request.headers.get("host"), site.domains, dev)) {
      return { error: Response.json({ error: "This website is not allowed" }, { status: 403, headers }) };
    }
    headers["Access-Control-Allow-Origin"] = origin;
  }
  if (!site.enabled && request.method !== "OPTIONS" && !isPreview(request)) {
    const status = request.method === "GET" ? 200 : 403;
    return { error: Response.json({ enabled: false }, { status, headers }) };
  }
  return { site, headers };
}

export async function preflight(request: Request, context: Context) {
  const { error, headers } = await openRequest(request, context);
  if (error) return error;
  return new Response(null, {
    status: 204,
    headers: {
      ...headers,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
    },
  });
}

/** Reads a JSON object, or returns null if it is missing, invalid or too large. */
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("content-length")) > 64_000) return null;
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const asText = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
