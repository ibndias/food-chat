import "dotenv/config";
import { createApp } from "./app.js";
import { analyzeImage, streamCompletion } from "./openrouter.js";

const apiKey = process.env.OPENROUTER_API_KEY;
const model = process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it";
const port = Number(process.env.PORT || 8787);

if (!apiKey) {
  console.error("Missing OPENROUTER_API_KEY in server/.env");
  process.exit(1);
}

const app = createApp({ analyzeFn: analyzeImage, streamFn: streamCompletion, apiKey, model });
app.listen(port, () => console.log(`Food Chat server on http://localhost:${port}`));
