# Food Chat

Upload a food photo → get an estimated FDA Nutrition Facts label → chat about it.

## Setup

1. `cd server && npm install`
2. `cd ../client && npm install`
3. Put your OpenRouter key in `server/.env` (see `server/.env.example`).

## Run (two terminals)

- Server: `cd server && npm run dev`  (http://localhost:8787)
- Client: `cd client && npm run dev`  (Vite prints the URL; it proxies /api to the server)

## Test

- `cd server && npm test`
- `cd client && npm test`

## Notes

- Nutrition numbers are AI estimates, not lab values.
- Session is ephemeral — refresh clears everything.
- Model id is set via `OPENROUTER_MODEL` in `server/.env`.
