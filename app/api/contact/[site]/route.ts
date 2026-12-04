import { asText, openRequest, preflight, readBody } from "@/lib/api";
import { isRateLimited } from "@/lib/rate-limit";

export const OPTIONS = preflight;

export async function POST(request: Request, context: RouteContext<"/api/contact/[site]">) {
  const { error, site, headers } = await openRequest(request, context);
  if (error) return error;
  const fail = (message: string, status: number) => Response.json({ error: message }, { status, headers });

  if (!site.webhook) return fail("Messages are not set up", 404);
  if (await isRateLimited(request.headers, "contact", 5, 600)) return fail("Too many messages", 429);

  const body = await readBody(request);
  // Hidden field that only bots fill in.
  if (body?.website) return Response.json({ ok: true }, { headers });
  const name = asText(body?.name, 100);
  const email = asText(body?.email, 200);
  const message = asText(body?.message, 2000);
  if (!name || !message || !/^\S+@\S+\.\S+$/.test(email)) return fail("Please fill in every field", 400);

  try {
    const response = await fetch(site.webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site: site.id, name, email, message,
        page: asText(body?.page, 300),
        text: `New message for ${site.name} from ${name} (${email}): ${message}`,
      }),
      // A redirect could lead to an address that was not checked.
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch (cause) {
    console.error("[contact] webhook failed:", cause instanceof Error ? cause.message : cause);
    return fail("Could not send the message", 502);
  }
  return Response.json({ ok: true }, { headers });
}
