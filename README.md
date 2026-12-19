# RIHLA

RIHLA plans a day out in Al Dhafra, in the west of Abu Dhabi. Pick a place, or describe your day to the AI agent. RIHLA builds the route, suggests what to bring from the family businesses along the way, and books the pickups. Local businesses get a workspace to take those orders, keep stock and reach visitors.

The current app is in [`frontend/`](frontend/) (Next.js, shadcn/ui, MapLibre) and talks to the FastAPI service in [`api/`](api/). See [frontend/README.md](frontend/README.md) for the screens and structure. The earlier prototype in `web/` is described further down.

## See it

[![The RIHLA walkthrough: asking the AI agent for a Liwa day](docs/images/walkthrough-preview.gif)](frontend/public/film/walkthrough.mp4)

▶️ **[Watch the full walkthrough (1 min 54 s)](frontend/public/film/walkthrough.mp4)**: a recording of the real app, from asking the agent to a family kitchen preparing the order. The same film plays on the home page.

| | |
| --- | --- |
| ![Explore: the home page with the AI agent prompt](docs/images/explore.jpg) | ![The AI agent proposing a Liwa day with its total and stops](docs/images/agent.jpg) |
| **Explore.** Ask for a day out in your own words, or start from a place. | **AI agent.** It searches, prices the route and proposes a plan you can apply. |
| ![Discover: the map with a selected place and what pairs well with it](docs/images/discover.jpg) | ![My trip: supplies suggested for the chosen places, with a search for honey](docs/images/supplies.jpg) |
| **Discover.** Every place on a map, with what pairs well with it nearby. | **What to bring.** Supplies suggested for your places, from local suppliers on the route. |
| ![The planned route with timings, pickups and total cost](docs/images/plan.jpg) | ![Bookings: each supplier's progress and rating buttons](docs/images/bookings.jpg) |
| **Route and cost.** Order of stops, pickups and the full price. | **Bookings.** Follow each supplier as they prepare the order, then rate them. |
| ![Business workspace: a new order waiting to be prepared](docs/images/workspace.jpg) | ![Closing card: Your day out in Al Dhafra starts with one place](docs/images/closing.jpg) |
| **Business workspace.** Orders, customers and stock for local family businesses. | **Start planning.** Your day out in Al Dhafra starts with one place. |

## Run it locally

Tested on Windows with Python 3.14 and Node 24. From the project root:

```powershell
.\scripts\setup.ps1
.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8011
```

Then, in a second window:

```powershell
cd frontend
npm install
npm run dev -- --port 3100
```

Open http://localhost:3100. The web app sends every `/api/*` request to the API (`RIHLA_API`, default `http://127.0.0.1:8011`), so sign-in cookies stay on one site.

### Sample accounts

The API creates two demo accounts when it starts, and the sign-in page has a button for each, so you can try both sides without signing up:

| Account | Email | Password |
| --- | --- | --- |
| Visitor | `visitor@rihla.example` | `rihla-visitor` |
| Business (owner of Liwa Beekeepers) | `business@rihla.example` | `rihla-business` |

Set `RIHLA_SAMPLE_ACCOUNTS=0` to leave them out.

### The AI agent

"Ask RIHLA" is an agent with three tools: find places and local businesses, price a trip with the real route planner, and draft a calendar reminder. It proposes a plan, and nothing changes in the visitor's trip until they apply it.

- **Gemini:** used when `GEMINI_API_KEY` is set, in the server environment (as on Render) or in a git-ignored `.env` at the project root. `RIHLA_GEMINI_MODEL` picks the model (default `gemini-2.5-flash`).
- **Ollama:** used when there is no key, with `RIHLA_LOCAL_MODEL` (default `granite4:3b`) on port 11435.
- `RIHLA_AGENT_PROVIDER=gemini` or `ollama` forces one.

The same key also powers request reading, shopping-list photos and plan explanations (see "Optional hosted AI" below).

### Walkthrough film

The "How RIHLA works" video on the home page is a screen recording of the real app, with captions, chapters and a closing card. After changing the UI, re-record it with `node scripts/record-walkthrough.mjs` in `frontend/`. Details are in [frontend/README.md](frontend/README.md).

### Checks

```powershell
.\.venv\Scripts\python.exe -m pytest -q
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

## Deploy to Render

[`render.yaml`](render.yaml) describes one Docker web service. The [`Dockerfile`](Dockerfile) builds `frontend/` as a standalone Next.js server and runs it next to the API in the same container. On first deploy Render asks for `GEMINI_API_KEY`; enter it in Render, never in git. The database lives in `/tmp`, so orders and new accounts reset when the service restarts; the sample accounts are created again on every start.

## Previous prototype (`web/`)

Plan a visit to Al Dhafra, compare pickup options, confirm one demo order across suppliers and repeat the process for commercial purchasing. See the [development handoff](HANDOFF.md) for its status and [implementation plan](implementation.md) for design decisions. The sections below describe that prototype.

### Open the prototype on this computer

Double-click **Start RIHLA.cmd**. The launcher opens [RIHLA](http://127.0.0.1:8010) in your browser. Keep the server window open. Press Ctrl+C in that window to stop it. If a server is already running, the launcher just opens the app.

Everything here is a local hackathon simulation. Use fictional information only. Portal switching has no authentication. Keep the server on loopback. No purchases, bookings, messages or payments leave the demo.

### Three-minute walkthrough

1. On **Explore**, select **See an example** for a family of five visiting Liwa, with four short tips. Your own draft is kept and returns when you leave the example. To test input separately, select **Plan my trip** and upload [family-list.txt](data/family-list.txt). Clear matches go straight to **Check**, where you can edit them. Uncertain ones ask you first.
2. On **Compare**, switch from **Best value** to **Community first**. Inspect the supplier split, total and local spending. Try one hub versus farm collection. Select **Change my trip** and remove the farm to see its pickup disappear. Open the conventional comparison. Lower the budget to AED 100 to see alternatives, then restore it.
   The itinerary spreads visits over the days of the trip, with the pickup in place and numbers that match the map. **Open in Google Maps** hands the route to Google. **Share this trip** copies a link that holds the whole trip, so nothing is stored on the server. Place details on Explore can show a Google map, loaded only on request.
3. Choose **Continue to checkout**. This rechecks current stock, terms and capacity. Confirm within ten minutes. **Collect** shows where to pick up, when, and which local businesses you supported. Check **Profile** for the order and use the footer or portal menu to open **Business**. Choose a supplier with an open order. Mark it preparing, ready and completed. Repeat for the other suppliers and complete the visit under Experience hosts. Return to Profile for completed impact.
4. In **Supply**, add dates and set a limit on **New order**. Select **Make this a repeat order** and choose today's date in Dubai. Schedule a weekly list and approve the first quote. Try another schedule with automatic approval enabled and an AED 1 limit to see a blocked cycle. The server checks due dates every minute while running. Future dates do not reserve stock.
5. To demonstrate a shortage, change available inventory in Business. In Journey, pin that supplier for the affected product. Increase the quantity above availability, then report unmet demand. Open **Sales** in Business to see the request.

The front-page walkthrough is recorded from the real app. After a visible change, build the site, then run `node scripts/record.cjs wide` and `node scripts/record.cjs phone`, and build again.

### New installation or rebuild

Tested on Windows with Python 3.14, Node 24, npm 11 and Edge. First installation needs internet. Run these commands from the project root in PowerShell.

```powershell
.\scripts\setup.ps1
.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8010
```

The setup script creates a project virtual environment, installs requirements, runs npm ci and builds the Next.js static export. For frontend changes run `npm run build` and restart the server. For development run `npm run dev` and, separately, `.\.venv\Scripts\python.exe -m uvicorn api.main:app --reload --port 8000`. Use the default Next port 3000.

#### Optional hosted AI

Put `GEMINI_API_KEY=...` in a `.env` file at the project root (it is git-ignored and read when the server starts), or set it in the server environment. RIHLA then uses Google Gemini for reading requests, shopping-list photos and the "Why this plan?" explanation. RIHLA_GEMINI_MODEL defaults to gemini-2.5-flash, with gemini-3.1-flash-lite as a fallback when Google reports the main model busy. OPENAI_API_KEY still works when no Gemini key is set (RIHLA_MODEL defaults to gpt-4.1-mini). Without either key the app runs in local mode with text parsing only. Do not place a key in browser code, the launcher or source control. Hosted requests may incur charges. The service sends submitted text and images to the configured provider (Google or OpenAI). The explanation button sends computed plan data. Remove personal details from receipts.

Without a key, local matching, manual editing, the sample, TXT/CSV lists, optimization, comparison, checkout and portals work offline. The simple parser is intentionally limited. Verify quantities, unit conversions, exclusions, dates and budgets manually. Photos require hosted vision. JPEG, PNG and WebP files must be under 4.8 MB. No gallery uploads are persisted by the server. The demo keeps drafts in browser storage and orders in SQLite.

### Prototype checks

```powershell
.\.venv\Scripts\python.exe -m pytest -q
npm run build
node scripts/journey.cjs
```

The browser test starts a separate instance on 8127 with an isolated database under screens, disables hosted AI, exercises all portals and saves local screenshots. Requires installed Edge. Set BROWSER_CHANNEL to chrome for Chrome. The visual preview helper scripts/preview.cjs expects the main server on 8010.

To start with clean records, stop the server and rename data/demo.sqlite to an unused backup name. Clear site storage for the local origin, then relaunch. Alternatively set RIHLA_DB to another database path and use a new browser profile.

## How calculations work

- **api/catalog.py** defines supported places, fictional suppliers, product units, reference prices and validation. The catalogue has eleven product types, ten supplier profiles, eleven places and a regional event calendar. Existing databases gain new suppliers and offers on first load without losing edits. A chain is included as a comparison supplier. Prices use integer fils. A zero overall budget means no cap.
- **api/intelligence.py** validates hosted extraction with Pydantic. Local MiniLM embeddings rank catalogue descriptions by cosine similarity. Users approve the match. Only whole recognized equivalent packs carry over a receipt total. Unmatched reference prices are excluded from both comparison subtotals.
- **api/routing.py** enumerates orders of selected stops for each candidate hub, using directed road distances and minutes. Visits start at 08:00 and must finish by 18:00, with 15 minutes per collection. Each hub has a shortest feasible route. The display is a modeled itinerary, unsuitable for navigation.
- **api/solver.py** assigns exact requested quantities with OR-Tools CP-SAT. Reachable supplier groups depend on road time, preparation time and the pickup window. Hard constraints include stock, capacity, supplier locks, accessibility and budgets. Ranking combines price, elapsed time, handling effort and reference-valued local sourcing. Each goal is first scaled to the spread between the trip's cheapest, quickest and most local plans, so the priority weights compare like with like. A supplier that shares a line takes at least a quarter of it, or all of its stock. Producer and family shares earn extra weight. Distribution credit requires at least 10% of basket reference value and concentration credit caps at half. These are adjustable demo assumptions. Price rises alone cannot increase participation. The app compares a single hub to optional farm collection at an existing visit. Substitution examples cover Khalas and Rutab dates.
- **api/store.py** serializes checkout changes in a SQLite transaction. **api/supply.py** checks each cycle against current rules. Delivery windows are requests and routing is town-level. The service does not dispatch a carrier or guarantee a delivery slot. Demo schedules order exact catalogue items only.
- Visitor fees are AED 2 service and AED 5 hub handling plus AED 2 and 6 fils per road minute per consolidated supplier. Commercial fees use AED 5 service and AED 18 delivery plus supplier handling. A farm handoff bypasses its transfer fee. Completed experience commission is 10%. Local spending reports independent goods sales, excluding fees and bookings. It does not estimate profits or verified retention. Seasonal summaries use December and January. Forecasting is deferred.

## Data and attribution

- Driving distances, modeled durations and simplified route shapes from [OSRM](https://project-osrm.org/) using [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. The matrix includes a comparison market. The offline SVG uses [Natural Earth](https://www.naturalearthdata.com/) shapes via world-atlas. scripts/roads.cjs converts a saved OSRM multi-leg response with GeoJSON steps to the map fixture. Regional anchors are illustrative and require local validation. [Tel Moreeb regional reference](https://visitabudhabi.ae/en/things-to-do/nature-and-wildlife/natural-wonders/tel-moreeb).
- Quantized [MiniLM model and tokenizer](https://huggingface.co/Xenova/all-MiniLM-L6-v2) included for offline inference. See the [original model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) and [Apache 2.0 license](https://www.apache.org/licenses/LICENSE-2.0).
- Places, seasons and events are summarised from [Visit Abu Dhabi](https://www.visitabudhabi.ae/en/where-to-go/regions/al-dhafra), [Abu Dhabi Media Office](https://www.mediaoffice.abudhabi/en/tourism/under-the-patronage-of-hamdan-bin-zayed-liwa-international-festival-2026-liwa-2026-to-take-place-in-al-dhafra-region/), [WAM on the 20th Al Dhafra Festival](https://www.wam.ae/en/article/c132qw2-under-patronage-uae-president-20th-dhafra-festival), [WAM on the Dates Festival](https://www.wam.ae/en/article/blywk7y-dhafra-dates-festival-auction-launch-october) and [Abu Dhabi Culture](https://abudhabiculture.ae/en/cultural-heritage/tangible/cultural-landscapes-and-oases/liwa-oasis). Only the Al Dhafra Festival row uses published dates for this edition. Other rows show the usual season. Visits, makers and prices remain demo data. Places without original photography show an Arabic name plate. Arabic text uses Amiri via Fontsource.
- Images in web/public are original AI-generated travel illustrations. They document no real supplier, partnership or exact site. Bodoni Moda and DM Sans are served locally via Fontsource. Icons are Phosphor.

This is a single-machine demo. Before any public launch add identity and tenant isolation, permission enforcement, private storage, reviewed data policies, live stock feeds, verified route and accessibility information, payment infrastructure and production scheduling.

Six photographs in `web/public/photos` (Liwa forts, Sir Bani Yas, a decorated camel, working dhows, honey jars and a Sadu cushion) come from Wikimedia Commons under CC BY-SA licences. They were resized and cropped, and each is credited on the image and on the Terms page (`web/app/photos.ts`). Other images are illustrations made for the demo.
