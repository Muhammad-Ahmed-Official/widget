import { asText, openRequest, preflight, readBody } from "@/lib/api";
import { openStatus } from "@/lib/hours";
import { type ChatMessage, streamReply } from "@/lib/llm";
import { findAnswer } from "@/lib/match";
import { systemPrompt } from "@/lib/prompt";
import { isRateLimited } from "@/lib/rate-limit";
import type { QA, Reply, Site } from "@/sites/types";

export const OPTIONS = preflight;

function fixedReply(site: Site, entry: QA): Reply {
  if ("answer" in entry) return { text: entry.answer };
  const status = openStatus(site);
  if (entry.action === "open-status" && status) return { text: status.text };
  return {
    contact: true,
    text: !status
      ? "Of course! Pick the way you prefer:"
      : status.open
        ? "Of course! The team is available right now — pick the way you prefer:"
        : "Of course! We’re closed right now, but here’s how to reach us:",
  };
}

/** Earlier messages sent by the browser, starting with one from the visitor. */
function readHistory(value: unknown): ChatMessage[] {
  const messages = (Array.isArray(value) ? value.slice(-10) : []).flatMap((item): ChatMessage[] => {
    const content = asText(item?.content, 1000);
    return content && (item.role === "user" || item.role === "assistant") ? [{ role: item.role, content }] : [];
  });
  const start = messages.findIndex((message) => message.role === "user");
  return start < 0 ? [] : messages.slice(start);
}

export async function POST(request: Request, context: RouteContext<"/api/chat/[site]">) {
  const { error, site, headers } = await openRequest(request, context);
  if (error) return error;
  if (await isRateLimited(request.headers, "chat", 20, 60)) {
    return Response.json({ error: "Too many messages" }, { status: 429, headers });
  }

  const body = await readBody(request);
  const message = asText(body?.message, 500);
  const entry = body?.qaId
    ? site.qa.find((item) => item.id === body.qaId)
    : findAnswer(site.qa, message, asText(body?.page, 300) || "/");
  if (entry) return Response.json(fixedReply(site, entry), { headers });
  if (!body || !message) return Response.json({ error: "Missing message" }, { status: 400, headers });

  const stream = await streamReply(
    [
      { role: "system", content: systemPrompt(site) },
      ...readHistory(body.history),
      { role: "user", content: message },
    ],
    request.signal,
  );
  if (!stream) {
    const reply: Reply = { text: "I can’t answer that one right now, but the team can help:", contact: true };
    return Response.json(reply, { headers });
  }
  return new Response(stream, {
    headers: {
      ...headers,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
