import { openRequest, preflight } from "@/lib/api";
import type { PublicSite } from "@/sites/types";

export const OPTIONS = preflight;

const initials = (name: string) =>
  name.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "").join("");

export async function GET(request: Request, context: RouteContext<"/api/widget/[site]">) {
  const { error, site, headers } = await openRequest(request, context);
  if (error) return error;

  const { id, name, icon, logoUrl, theme, position, launcher, status, greeting, contacts } = site;
  const body: PublicSite = {
    id, name, icon, logoUrl, theme, position, launcher, status, greeting, contacts,
    enabled: true,
    initials: initials(name),
    chips: site.qa.flatMap((entry) => (entry.chip ? [{ id: entry.id, label: entry.question }] : [])),
    contactId: site.qa.find((entry) => "action" in entry && entry.action === "contact")?.id ?? null,
    leaveMessage: Boolean(site.webhook),
  };
  // Requests from the same server are previews, which must show the latest changes.
  const cache = request.headers.has("origin") && site.enabled ? "public, max-age=60" : "no-store";
  return Response.json(body, { headers: { ...headers, "Cache-Control": cache } });
}
