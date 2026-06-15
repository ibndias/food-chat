const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

function headers(apiKey) {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "HTTP-Referer": "http://localhost",
    "X-Title": "Food Chat",
  };
}

export async function analyzeImage({ apiKey, model, messages }) {
  const res = await fetch(ENDPOINT, {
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

export async function streamChat({ apiKey, model, messages, onToken }) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({ model, messages, temperature: 0.6, stream: true }),
  });
  if (!res.ok || !res.body) {
    const detail = res.body ? await res.text() : "";
    throw new Error(`OpenRouter ${res.status}: ${detail.slice(0, 300)}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";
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
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) {
          full += delta;
          onToken(delta);
        }
      } catch {
        // ignore keep-alive / partial lines
      }
    }
  }
  return full;
}
