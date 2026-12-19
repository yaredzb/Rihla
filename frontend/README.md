# RIHLA frontend (v2)

A clean-slate visitor interface for RIHLA, built separately from the original `web/` app. The FastAPI backend in `api/` is unchanged and stays the source of truth.

Stack: Next.js 16 (App Router), Tailwind CSS v4, shadcn/ui (Base UI primitives) and lucide icons.

## Run it

1. Start the API from the repo root, as before:

   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8011
   ```

2. Start this app:

   ```powershell
   cd frontend
   npm install
   npm run dev -- --port 3100
   ```

Open http://localhost:3100. Booking requires a visitor account. The header bell is a "What's on" feed (events, offers, partnerships; filterable, near-trip first). Maps use MapLibre with OpenFreeMap tiles (online), falling back to the built-in SVG map; its worker is copied to `public/` on `npm install`.

To point at another API without touching the code, set `RIHLA_API` in `frontend/.env.local` (e.g. `RIHLA_API=http://127.0.0.1:8012`). Every `/api/*` request is proxied to `RIHLA_API` (default `http://127.0.0.1:8011`, see `next.config.ts`), so session cookies stay first-party.

### The AI agent (Ask RIHLA)

The agent uses **Google Gemini** when `GEMINI_API_KEY` is set (in the server environment, as on Render, or in a git-ignored `.env` at the project root). Without a key it uses a local **Ollama** model (`RIHLA_LOCAL_MODEL`, default `granite4:3b`, on port 11435 as described in `HANDOFF-NEXT.md`). `RIHLA_AGENT_PROVIDER=gemini` or `ollama` forces one; `RIHLA_GEMINI_MODEL` picks the Gemini model. Either way the agent has the same three tools (find places and businesses, price a trip with the planner, draft a reminder) and nothing changes until the visitor applies the proposal.

### Sample accounts

The API creates two demo accounts when it starts, and the sign-in page has a button for each:

| Account | Email | Password |
| --- | --- | --- |
| Visitor | `visitor@rihla.example` | `rihla-visitor` |
| Business (owner of Liwa Beekeepers) | `business@rihla.example` | `rihla-business` |

Set `RIHLA_SAMPLE_ACCOUNTS=0` to leave them out.

### The walkthrough film

The "How RIHLA works" video on Explore is a recording of the real app, not a mock-up. After changing the UI, re-record it:

```
node scripts/record-walkthrough.mjs
```

It builds the app, starts a throwaway API and database, drives the whole flow in Chromium (agent, map, trip, sign-up, booking, tracking, rating, business claim and workspace), cuts out waiting time, and writes `public/film/walkthrough.mp4`, `public/film/poster.jpg` and `public/film/walkthrough.json` (chapters and captions). It needs Playwright's Chromium, ffmpeg and a model for the agent (Ollama, or Gemini with `GEMINI_API_KEY`). Add `--no-build` to reuse the last build and `--debug` to save a screenshot per step.

### Deploying (Render)

The root `Dockerfile` builds this app as a standalone Next server and runs it next to the API in one container; `render.yaml` asks for `GEMINI_API_KEY` on first deploy.

## Screens

| Route | Purpose |
| --- | --- |
| `/` Explore | Photo hero with the AI agent prompt, walkthrough film, AI agent examples, auto-rolling places carousel, family businesses, sample Liwa trip, year calendar |
| `/discover` | Swipe deck ranked from your last stop, with live drag feedback, undo, ← → keys and trip summary with map. `?from=<business>` anchors it to a business |
| `/trip` My trip | Step 1 Build (who, where, places, supplies, priority). Step 2 Route & cost (timeline, map, purchases, comparison, reserve) |
| Ask RIHLA (floating button, every page) | Drawer conversation that keeps going between screens. Proposals stay out of your trip until you select Apply. Calendar reminders download as `.ics` |
| `/places/[id]`, `/businesses/[id]` | Listing details, "Pairs well with" suggestions, star ratings and reviews, phone, message a business |
| `/account`, `/messages` | Sign in or register, your reviews, two-way inbox |
| `/bookings` | Visitor bookings: per-supplier progress (Received → Preparing → Ready → Collected), cancel before preparation, rate places and suppliers |
| `/business/register` | Open business sign-up: details, kind, map location picker, phone, owner account. An invite code is only required when `RIHLA_BUSINESS_INVITE` is set |
| `/business` | Landing when signed out. Workspace when signed in: overview, orders, customers, inventory (products, prices, stock, capacity), listing & location, partners, inbox |

## Structure

- `src/providers`: app-wide state. `data-provider` holds the catalogue, community and account. `trip-provider` keeps the guest trip draft in localStorage under `rihla:trip:v2`. `assistant-provider` keeps the conversation in memory.
- `src/components/shell`: header, mobile bottom nav and account menu.
- `src/components/ui`: generated shadcn components. Add more with `npx shadcn@latest add <name>`.
- `src/lib`: API client, types that mirror the backend, formatting and trip presets.

Prices from the API are integer fils. Use `aed()` from `src/lib/format.ts` to display them.
