const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

function headers(apiKey) {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "HTTP-Referer": "http://localhost",
    "X-Title": "Food Chat",
  };
}

// fetch() that turns opaque network failures ("fetch failed") into a clear,
// actionable message exposing the underlying cause (e.g. ETIMEDOUT, ENOTFOUND).
async function orFetch(options, retries = 1) {
  try {
    return await fetch(ENDPOINT, options);
  } catch (e) {
    if (retries > 0) return orFetch(options, retries - 1); // transient network blip
    const code = e?.cause?.code || e?.code;
    throw new Error(`Could not reach OpenRouter${code ? ` (${code})` : ""}. Check your connection and try again.`);
  }
}

export async function analyzeImage({ apiKey, model, messages }) {
  const res = await orFetch({
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({ model, messages, temperature: 0.3 }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`OpenRouter ${res.status}: ${detail.slice(0, 300)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

// Streams a chat completion. Content deltas are forwarded to onToken as they
// arrive; tool-call deltas are accumulated by index. Resolves to
// { text, toolCalls } where toolCalls is [] when the model answered directly.
export async function streamCompletion({ apiKey, model, messages, tools, onToken }) {
  const body = { model, messages, temperature: 0.6, stream: true };
  if (tools && tools.length) {
    body.tools = tools;
    body.tool_choice = "auto";
  }
  const res = await orFetch({
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    const detail = res.body ? await res.text() : "";
    throw new Error(`OpenRouter ${res.status}: ${detail.slice(0, 300)}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";
  const calls = []; // accumulated by index: { id, name, arguments }
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload);
        const delta = json.choices?.[0]?.delta;
        if (!delta) continue;
        if (delta.content) {
          full += delta.content;
          if (onToken) onToken(delta.content);
        }
        for (const tc of delta.tool_calls ?? []) {
          const i = tc.index ?? 0;
          const slot = (calls[i] ??= { id: "", name: "", arguments: "" });
          if (tc.id) slot.id = tc.id;
          if (tc.function?.name) slot.name = tc.function.name;
          if (tc.function?.arguments) slot.arguments += tc.function.arguments;
        }
      } catch {
        // ignore keep-alive / partial lines
      }
    }
  }
  const toolCalls = calls
    .filter(Boolean)
    .map((c, i) => ({
      id: c.id || `call_${i}`,
      type: "function",
      function: { name: c.name, arguments: c.arguments || "{}" },
    }))
    .filter((c) => c.function.name);
  return { text: full, toolCalls };
}

// Backward-compatible thin wrapper: returns just the streamed text.
export async function streamChat({ apiKey, model, messages, onToken }) {
  const { text } = await streamCompletion({ apiKey, model, messages, onToken });
  return text;
}
