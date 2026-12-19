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

For Ask RIHLA, run the WSL Ollama listener on port 11435 as described in `HANDOFF-NEXT.md`.

## Screens

| Route | Purpose |
| --- | --- |
| `/` Explore | Photo hero with a working prompt, how it works, places by region, sample Liwa trip, seasonal events |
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
