# Food Chat

Upload a food photo → get an estimated FDA Nutrition Facts label → chat about it.

![Food Chat screenshot](docs/screenshot.png)

## Getting Started

### Prerequisites

- Node.js 18+ (tested on v24)
- An [OpenRouter API key](https://openrouter.ai/keys)

### Setup

1. Clone the repo and `cd food-chat`.
2. Install dependencies:
   - `cd server && npm install`
   - `cd ../client && npm install`
3. Configure the server:
   - `cp server/.env.example server/.env`
   - Put your OpenRouter key in `server/.env` (`.env` is gitignored — never commit it).
4. Start both servers (see **Run** below), then open the URL Vite prints.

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
