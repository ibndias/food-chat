# Food Chat — Design

## Overview

A single-purpose webapp: upload a photo of food, get an FDA-style Nutrition Facts
label, then have a smooth, streaming back-and-forth conversation about the food.
Ephemeral — one session in memory, no accounts, no database.

## Goals

- Upload a food photo and see an estimated FDA Nutrition Facts label.
- Chat naturally about the food: streaming replies + tappable suggested questions.
- Feel fast and live.

## Non-Goals (YAGNI)

- No persistence, history, accounts, or daily/calorie tracking.
- No barcode scanning or external nutrition database lookup.
- No multi-photo meals in one session (re-upload replaces the current food).

## Analysis Engine

- **Provider**: OpenRouter.
- **Model**: a Gemma vision model on OpenRouter. Exact model id lives in an env var
  (`OPENROUTER_MODEL`) and is confirmed against OpenRouter's catalog at build time;
  a sensible default is set in `.env.example`.
- The same model handles both the vision pass (analyze) and the text chat.

## Stack

- **Frontend**: Vite + React SPA (plain CSS or CSS modules; no heavy UI lib).
- **Backend**: tiny Node + Express server. Sole jobs: hold `OPENROUTER_API_KEY`,
  proxy to OpenRouter, and shape requests/responses. Stateless.
- Repo layout:
  - `/server` — Express app.
  - `/client` — Vite React app.
  - dev: Vite dev server proxies `/api/*` to the Express server.

## Architecture & Components

### Frontend components

- `PhotoUpload` — file picker / drag-drop. Compresses image client-side before upload.
- `NutritionLabel` — renders the FDA Nutrition Facts label from a JSON facts object.
- `ChatPanel` — message list, streaming assistant bubble, 3 suggestion chips.
- `Composer` — text input + send.
- `App` — holds all session state in React memory: `foodContext`, `messages`,
  `suggestions`, `status`.

### Backend routes

- `POST /api/analyze`
  - Body: image (multipart or base64 JSON).
  - One OpenRouter vision call with a structured prompt.
  - Returns JSON: `{ facts, items, opening }` where
    - `facts` = nutrition fields (see below),
    - `items` = identified food items (short list of strings),
    - `opening` = a short friendly opening message describing the food.
- `POST /api/chat`
  - Body: `{ context, messages }` where `context` = text summary (items + facts +
    opening), `messages` = chat history.
  - Calls OpenRouter with streaming enabled; relays tokens to the client over SSE.
  - The model is instructed to end its reply with `<<<SUGGESTIONS>>>` followed by a
    JSON array of 3 short follow-up questions. The server splits on the delimiter:
    streams the prose as `token` events, then emits one `suggestions` event with the
    parsed array, then a `done` event. If the delimiter/JSON is missing or malformed,
    suggestions default to an empty array (chat still works).

## Data Flow

1. User uploads photo → `PhotoUpload` compresses → `POST /api/analyze`.
2. Server returns `{ facts, items, opening }`.
3. `NutritionLabel` renders `facts`; `opening` becomes the first assistant message;
   initial suggestion chips shown.
4. User sends a message (typed or chip) → `POST /api/chat` with `context` + history.
5. Server streams tokens (SSE) → `ChatPanel` appends to the live bubble; on
   `suggestions` event, chips update; on `done`, the turn completes.

**Decision — chat context is text, not the image.** The image is sent only to
`/analyze`. Chat turns carry the *derived* text context (items + label + opening),
not the image. Cheaper, faster, and sufficient for natural conversation about the food.

## Nutrition Label

FDA Nutrition Facts styling (heavy top/divider rules, large bold "Calories").
Fields produced by the model (all estimates):

- Serving size (= the pictured portion) and approximate amount.
- Calories.
- Total Fat (g, %DV), Saturated Fat, Trans Fat.
- Cholesterol, Sodium.
- Total Carbohydrate (g, %DV), Dietary Fiber, Total Sugars, Added Sugars.
- Protein.
- Vitamin D, Calcium, Iron, Potassium (amount + %DV).

The label carries a visible "AI estimate — not a substitute for lab analysis" note.
Missing/unknown fields render as "—" rather than guessing zero.

## Error Handling

- OpenRouter / network failure → inline error message in chat with a Retry action;
  analyze failure → error state on the upload panel with Retry.
- Oversized image → client compresses/resizes before upload (cap longest edge,
  re-encode JPEG) so requests stay within limits.
- Non-food photo → model reports it isn't food; label shows an empty state with a
  prompt to upload a food photo.
- Malformed model JSON (analyze) → server returns a clear error; client shows retry.

## Testing

- **Backend (unit)**: prompt-building, analyze-response parsing/validation, and the
  SSE + `<<<SUGGESTIONS>>>` splitting logic — all against a mocked OpenRouter client.
- **Frontend (smoke)**: `NutritionLabel` renders a sample facts object; `ChatPanel`
  appends streamed tokens and renders chips.

## Config

- `.env` (server): `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `PORT`.
- `.env.example` committed with placeholders + the default model id.
- Key never reaches the client; all OpenRouter calls go through the Express proxy.
