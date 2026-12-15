# RIHLA development handoff

**15 December 2026 · Tatweer Hackathon · Track 2 · Al Dhafra, Abu Dhabi**

The local hackathon MVP works across Visitor, Business and Supply. The most recent change is the redesigned Profile page. Start with [the running app](http://127.0.0.1:8010/), [Profile](http://127.0.0.1:8010/#Profile), [the demo guide](README.md) and [the agreed implementation plan](implementation.md). This handoff describes the actual build. The plan also contains aspirations.

## Start here

- The source is on [GitHub · yaredzb/Rihla · main](https://github.com/yaredzb/Rihla/tree/main). The [MVP implementation commit](https://github.com/yaredzb/Rihla/commit/afdcf2fd7755a85bdd38ea869b1ac6c1afb483d9) includes the redesigned profile, model, routing data, tests and [approved mobile concept](docs/visual-concept.png). This handoff follows that commit. The repository is public. The application runs locally and has no public deployment.
- For a fresh checkout, run `git clone https://github.com/yaredzb/Rihla.git` and `cd Rihla`. On the original machine, the existing workspace tracks `origin/main`. Check `git status` before pulling changes. The ZIP is a source snapshot without Git metadata.
- On the original Windows machine double-click **Start RIHLA.cmd**. The local server was responding on port 8010 and serving the latest export at handoff. Keep the server window open. A different machine needs its own installation.
- For a new Windows installation, use the clone or extract the entire archive. Install Python 3.14 and Node 24 with npm. Run the commands below in PowerShell from the project root. Internet is required for dependency installation. Both versions include the embedding model, map fixtures, imagery and source.
- The demo uses shared inventory and orders. Keep it on loopback and use fictional data. Do not expose the unauthenticated role switcher publicly.

```powershell
.\scripts\setup.ps1
.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8010
```

## Show the central idea

1. In Explore, select **Plan my journey** and **Load sample trip**. This replaces the active draft. The editable family trip includes a Liwa farm visit. To demonstrate input separately, upload [the sample list](data/family-list.txt) and approve the suggested products.
2. Change **Best value** to **Community first**. Compare supplier allocations, elapsed time, fees and local purchases. Switch to hub plus farm collection if offered. Remove the farm and verify that its direct pickup disappears. A new optimum may equal the old one.
3. Lower the budget to trigger alternatives. Restore it before checkout. Only checkout holds inventory. A hold lasts ten minutes. Confirm the demo order and track it in Profile.
4. Open Business from the role menu or footer. Select a supplier with an active order and advance its status. Complete all suppliers and the experience host to populate Profile's completed impact.
5. In Supply, add dates and schedule a manual quote for today. Approve it. Repeat with automatic authorization and an AED 1 cap to show a blocked cycle. The scheduler runs while the server is active. These are simulated orders.

## Current design and behavior

Keep the mobile-first four-tab navigation **Explore · Market · Journey · Profile**. A single living draft links the map, basket and planner. Preserve the garnet and opal identity, editorial photography, Bodoni Moda headings, DM Sans controls, fine rules and restrained motion. The user rejected beige-only desert styling, interchangeable single-color themes and generic dashboard cards. The approved palette is garnet `#471D30`, opal `#C4DADD`, marine ink `#123743`, pearl `#F3F3EF` and limited rose copper accents.

Profile now has a Liwa cover, guest compass or personalized initials, editable display name, trip defaults, saved places, order tracking and local impact. Saving defaults can optionally update the current draft. Resetting a visitor draft uses saved defaults. Confirmed orders stay unchanged. Identity and preferences are browser-local. All visitors on the same demo server share visitor order history.

## Where to work

| Concern | Files |
| --- | --- |
| Navigation, persistence and shared UI | web/app/page.tsx, shared.tsx, layout.tsx, base.css |
| Profile | web/app/profile.tsx, profile-editor.tsx, profile.css, portals.tsx, impact.tsx |
| Discovery, market and map | web/app/explore.tsx, market.tsx, atlas.tsx, land.json, legs.json |
| Planning through checkout | web/app/intake.tsx, planner.tsx, results.tsx, checkout.tsx |
| Supplier and commercial views | web/app/business.tsx, supply.tsx |
| FastAPI, data contracts and demo catalogue | api/main.py, api/catalog.py |
| Hosted extraction, vision, local MiniLM and explanations | api/intelligence.py, data/model.onnx, data/tokenizer.json |
| OR-Tools CP-SAT and road-matrix routing | api/solver.py, api/routing.py, data/roads.json |
| SQLite, checkout holds and recurring cycles | api/store.py, api/supply.py |
| Verification | tests/, scripts/journey.cjs, scripts/preview.cjs |

Next.js exports to web/out. FastAPI serves both the export and API. Development uses Next on 3000 and FastAPI on 8000. After UI edits rebuild with `npm run build`. Restart the API after Python changes. No API key is required for local matching or optimization.

## Verification and limits

- Production build and TypeScript passed. All 11 Python tests passed again at handoff. The isolated Edge walkthrough passed after the Profile redesign, including edit persistence, bookmarks, mobile upload, multi-supplier checkout, supplier updates, commercial approval and reload. Selected screenshots in the handoff bundle use test data.
- Hosted AI was **disabled** at handoff. Live model, image and receipt extraction and generated explanations remain unverified. Configure OPENAI_API_KEY in the server environment only and restart. RIHLA_MODEL defaults to gpt-4.1-mini. Use a redacted test receipt. The offline parser is deliberately limited. Verify quantities, pack sizes, exclusions and caps manually.
- The solver calculates in integer fils and minutes. Routes use a curated OSRM matrix, with simplified road geometry and a Natural Earth SVG map. The selected stops, operating hours, service reach and cost coefficients constrain the search. The demo does not establish a real-world optimum.
- Supplier records, pricing, host visits, capacity and availability are illustrative. Delivery windows are requests. The automatic substitution example is limited to proposals for two date varieties, with visitor approval. Schedules order exact catalogue items. Personal impact counts completed independent goods purchases only. No real payments, carrier dispatch, authentication, supplier onboarding or forecasting.
- The browser stores the draft and profile under `rihla-v1`. SQLite stores shared demo state at data/demo.sqlite. Preserve the original database. For clean rehearsals use a separate RIHLA_DB path and fresh browser profile. The archive excludes live records, environment variables and installed dependencies.

## Checks and next work

```powershell
.\.venv\Scripts\python.exe -m pytest -q
npm run build
node scripts/journey.cjs
```

The browser test starts an isolated server on port 8127 and uses Edge. Plan the next session around the following priorities.

1. Verify hosted extraction and explanation on a non-sensitive shopping list and receipt, including a partial match and a connection failure. Rehearse the offline fallback.
2. Test the fresh archive installation on the actual presentation computer. Validate travel data, model startup and supplier handoffs. Keep the approved visual style and modular boundaries.
3. Before a real pilot, replace fixtures with verified supplier and route data. Add authenticated roles, order ownership, privacy controls, production storage and reliable scheduling. Keep actual purchases distinct from profit and economic retention.

For a new assistant session, read HANDOFF.md, README.md and implementation.md, then inspect the current workspace and user changes before editing. Continue from the existing app and preserve the demo data unless asked to reset it.
