export const FACT_KEYS = [
  "servingSize",
  "calories",
  "totalFat",
  "saturatedFat",
  "transFat",
  "cholesterol",
  "sodium",
  "totalCarbohydrate",
  "dietaryFiber",
  "totalSugars",
  "addedSugars",
  "protein",
  "vitaminD",
  "calcium",
  "iron",
  "potassium",
];

export function normalizeFacts(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const key of FACT_KEYS) {
    out[key] = key in src && src[key] !== undefined ? src[key] : null;
  }
  return out;
}

const DELIMITER = "<<<SUGGESTIONS>>>";

export function splitSuggestions(text) {
  const str = typeof text === "string" ? text : "";
  const idx = str.indexOf(DELIMITER);
  if (idx === -1) return { reply: str.trim(), suggestions: [] };
  const reply = str.slice(0, idx).trim();
  const tail = str.slice(idx + DELIMITER.length).trim();
  try {
    const parsed = JSON.parse(tail);
    if (Array.isArray(parsed)) {
      return { reply, suggestions: parsed.filter((s) => typeof s === "string").slice(0, 3) };
    }
  } catch {
    // fall through
  }
  return { reply, suggestions: [] };
}
