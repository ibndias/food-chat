export function parseSseChunk(buffer) {
  const events = [];
  let rest = buffer;
  let idx;
  while ((idx = rest.indexOf("\n\n")) !== -1) {
    const frame = rest.slice(0, idx);
    rest = rest.slice(idx + 2);
    const line = frame.split("\n").find((l) => l.startsWith("data:"));
    if (!line) continue;
    const payload = line.slice(5).trim();
    try {
      events.push(JSON.parse(payload));
    } catch {
      // skip unparseable frame
    }
  }
  return { events, rest };
}

export async function analyze(imageDataUrl) {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageDataUrl }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Analyze failed (${res.status})`);
  }
  return res.json();
}

export async function chat({ context, messages, imageDataUrl }, { onToken, onSuggestions, signal }) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ context, messages, imageDataUrl }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`Chat failed (${res.status})`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const { events, rest } = parseSseChunk(buffer);
    buffer = rest;
    for (const ev of events) {
      if (ev.type === "token") onToken(ev.value);
      else if (ev.type === "suggestions") onSuggestions(ev.value);
      else if (ev.type === "error") throw new Error(ev.value);
      else if (ev.type === "done") return;
    }
  }
}
