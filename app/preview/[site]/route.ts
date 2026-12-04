import { settingsAllowed } from "@/lib/settings";
import { SITE_ID } from "@/lib/validate";

/** A plain page that runs the real widget with the latest saved settings. */
export async function GET(_request: Request, { params }: RouteContext<"/preview/[site]">) {
  const { site } = await params;
  if (!settingsAllowed || !SITE_ID.test(site)) return new Response("Not found", { status: 404 });
  return new Response(
    `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Preview</title>
<body style="background:#f1f5f9">
<script>
sessionStorage.removeItem("chat-widget:${site}");
window.ChatWidgetConfig = { site: "${site}", api: location.origin, open: true };
</script>
<script src="/widget.js" async></script>
</body>
</html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );
}
