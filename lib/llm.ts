export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
type Provider = { name: string; url: string; key?: string; model: string };

const STALL_MS = 20_000;

/** Providers that have a key, with the preferred one first. Both use the OpenAI request format. */
function providers(): Provider[] {
  const all: Provider[] = [
    {
      name: "gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      key: process.env.GEMINI_API_KEY?.trim(),
      model: process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
    },
    {
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      key: process.env.GROQ_API_KEY?.trim(),
      model: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
    },
  ];
  const preferred = process.env.AI_PROVIDER?.trim().toLowerCase() || "gemini";
  return all.filter((p) => p.key).sort((a, b) => Number(b.name === preferred) - Number(a.name === preferred));
}

async function* complete(provider: Provider, messages: ChatMessage[], signal: AbortSignal) {
  const stalled = new AbortController();
  const stop = () => stalled.abort(new Error("The AI provider took too long"));
  let timer = setTimeout(stop, STALL_MS);
  try {
    const response = await fetch(provider.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${provider.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: provider.model,
        messages,
        stream: true,
        max_tokens: 2000,
        // Other models may reject this setting.
        ...(/^(gemini-|openai\/gpt-oss)/.test(provider.model) && { reasoning_effort: "low" }),
      }),
      signal: AbortSignal.any([signal, stalled.signal]),
    });
    if (!response.ok || !response.body) {
      throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) return;
      clearTimeout(timer);
      timer = setTimeout(stop, STALL_MS);
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (!data || data === "[DONE]") continue;
        const text: unknown = JSON.parse(data).choices?.[0]?.delta?.content;
        if (typeof text === "string" && text) yield text;
      }
    }
  } finally {
    clearTimeout(timer);
    stalled.abort();
  }
}

/** Streams a reply, or returns null if no provider could answer. */
export async function streamReply(messages: ChatMessage[], signal: AbortSignal) {
  for (const provider of providers()) {
    const reply = complete(provider, messages, signal);
    try {
      const first = await reply.next();
      if (first.done) throw new Error("Empty reply");
      let next: string | undefined = first.value;
      return new ReadableStream<string>({
        async pull(controller) {
          if (next === undefined) {
            const result = await reply.next();
            if (result.done) return controller.close();
            next = result.value;
          }
          controller.enqueue(next);
          next = undefined;
        },
        async cancel() {
          await reply.return();
        },
      }).pipeThrough(new TextEncoderStream());
    } catch (error) {
      if (signal.aborted) return null;
      console.error(`[chat] ${provider.name} failed:`, error instanceof Error ? error.message : error);
    }
  }
  return null;
}
