# RIHLA implementation plan

**Connecting Journeys, Empowering Communities**

Tatweer Hackathon · Track 2 · Community · From Visitors to Opportunity · Al Dhafra, Abu Dhabi

[Approved visual concept](docs/visual-concept.png) · [Project repository](https://github.com/yaredzb/Rihla)

This is a planning snapshot for the hackathon MVP. The product decisions and visual direction are agreed. The stack, folder names and engineering details are proposals to validate against the repository. No implementation or test results are implied.

## Purpose

A family heading to Liwa can plan a trip and collect one order from several Al Dhafra businesses. The demo should show how a change in priorities affects the basket, route and local spending together.

Visitors may buy essentials before entering the region, and visitor spending may cluster around festival grounds. These are hypotheses to validate locally. RIHLA connects visitor purchases and experiences to independent suppliers, then uses the same infrastructure for year-round orders from households, farms, restaurants, work crews and small businesses.

Prioritize a complete working journey. The technical contribution is choosing products, suppliers, pickup points and a feasible itinerary together. A new stop can change sourcing. A new shopping requirement can change the route.

## In scope

- **Integrated discovery and intelligent planning.** Visitors can explore Al Dhafra through a cinematic, mobile-first destination guide or start planning directly from the homepage. Connect the interactive map, itinerary, editable basket, checkout and order tracking.

- **Living journey.** Visitors can start exploring immediately. Adding a stop, experience or product updates one persistent trip draft. Recalculate the route, basket and spending breakdown together, and explain meaningful changes. Keep explicit choices and confirmed purchases intact. For example, adding a farm visit may make direct pickup more convenient than a collection hub.

- **Curated regional network.** Visitors choose from supported starting points, verified destinations, suppliers and collection points across several Al Dhafra communities. Recalculate routes within this network when the trip or order changes. Free-form address search is outside the first demo.

- **Hybrid AI with offline resilience.** Hosted language and vision models interpret text, lists, receipts and images. Validate structured results before planning. Explain recommendations using calculated facts. Without internet, offer manual entry or clearly labelled saved inputs. Show calculated tradeoffs even when AI explanations are unavailable.

- **Local calculations.** Run semantic matching with local embeddings. Calculate supplier allocations, fees, pickup and itinerary together using precomputed road data, budget, stock, capacity and time constraints. Recalculate when priorities change. Keep orders, business workflows and impact calculations available on the demo computer without internet.

- **Customer-approved alternatives.** When a request cannot be met, explain the conflict and show calculated options where available. State which requirement each option would change and compare cost, travel, convenience and local spending. Keep the original request until the customer chooses. If no alternative works, identify what remains unresolved.

- **Intelligent hybrid collection.** Default to one consolidated pickup. Offer optional pickups at places already on the itinerary when they improve the plan. Show the change in price, fees, travel time, collection effort and local spending before acceptance. If a farm visit is removed, recalculate collection for its items.

- **Receipt and catalogue comparison.** Compare equivalent products at the same quantities and keep required trip stops fixed. Use validated historical receipt prices first, then a labelled demo supermarket catalogue for gaps. Show each price source and flag mixed totals. If an item has no benchmark, report matched subtotals and coverage only. Show fees separately and report when conventional shopping costs less. Break down local spending by business, category and community without claiming profit or net retention.

- **One modular application, three portals.** Explore, Business and Supply each have their own navigation and screens. A demo role switcher connects them. They share one backend, inventory and persistent database. Keep feature modules separate from shared UI, AI adapters, optimization and data access.

- **Business.** Split a confirmed order into supplier orders. Each business manages its own items, inventory and fulfilment. The visitor tracks one order. Show sales and unmet demand separately.

- **Supply.** Reuse the procurement engine so commercial buyers can compare quotes, schedule repeat orders and review their spending.

- Label demonstration data and include automated tests, setup instructions, a demo walkthrough, privacy information and terms.

## Visual identity

**One design system across three portals.** Use cinematic landscape photography for Explore, editorial photography and storytelling for the Market, and maps for planning, itineraries and impact. Keep the basket easy to scan. Use the same palette, typography, spacing and controls in denser Business and Supply screens.

[View the approved garnet and opal mobile concept](docs/visual-concept.png)

**Garnet and opal.** Use deep garnet `#471D30` for primary actions and opal `#C4DADD` for selected details and the inverse button on garnet. Use marine ink `#123743` on pearl oyster `#F3F3EF` for body copy and prices. Reserve rose copper `#B17260` for accents with distinct labels. Use editorial serif headings, sans-serif controls, aligned prices and fine dividers. Check labels against each photo and keep navigation stable across screens.

### Design rules

- Preserve the approved combination of cinematic discovery, an editorial marketplace and an atlas-style planner. Use natural light and regional imagery from the coast, oases, farms and dunes. Keep all colors easy on the eyes. Earlier desert-only and single-hue studies are superseded.
- Pair refined serif display type with a readable humanist sans serif. Use straight edges, generous margins, aligned numbers, subtle rules, restrained motion and consistent icons. Reserve large imagery for discovery. Keep forms, maps, prices and operational tables easy to scan.
- Avoid harsh gradients, pure white backgrounds, heavy shadows, glass effects, generic card grids, excessive rounding, neon, rainbow palettes, emojis, sparkle icons and decorative motion. Avoid Lucide, Inter, Geist and Space Grotesk. Use official SVGs for third-party brands when needed.
- Design for phone screens first, then desktop. Include keyboard focus, labelled controls, reduced motion, non-color cues, skeleton loading states, useful empty states and recoverable errors. Test photo overlays and dense views at actual sizes.
- The planning reference is illustrative. Verify image rights, map licensing and attribution for the app. Never present generated artwork as verified location evidence.

**Illustrative mobile flow.** In this generated sketch the Liwa hub costs AED 420 including collection. Adding pickup at an existing farm stop brings the same basket to AED 404. Show the AED 16 difference and the extra handoff before switching. Update the route, fee and total together. The map and prices are examples. Use road data, supplier attribution and computed totals in the app.

## Visitor navigation

| Tab | Main screens and actions |
| --- | --- |
| Explore | Regional map, heritage, landscapes, restaurants, farm visits and community-hosted experiences. Open details and add a stop. |
| Market | Browse categories, products and suppliers. Change quantities, compare equivalent offers and review substitutions. |
| Journey | Start or resume, edit requirements, compare plans, review pickup and basket, check out and track fulfilment. |
| Profile | Saved places, preferences, previous orders, repeat purchases and personal impact. |

The living journey progresses from initial input to an editable draft, calculated alternatives, confirmation, tracking and history. Keep all entry points on the same draft. Repeat purchases use current offers and capacity.

The four mobile tabs are **Explore · Market · Journey · Profile**. Journey opens the full-screen planner for a new trip or resumes the active trip. Visitors can edit the plan, review the basket and route, and track collection in the same place. On Explore, **Plan my journey** and **Upload a list** lead directly into that planner and preserve the current draft.

### Intelligent hybrid planner

Trip descriptions, uploaded lists or receipts, and manual edits populate one editable draft. Show departure, destination, dates or duration, group size, budget, interests, shopping quantities and priorities together. Flag uncertain details and ask focused questions before using them. Visitors review the draft and choose **Optimize my journey**. Later edits update the same journey.

### Flexible budgets

A stated budget may apply to groceries alone. Preserve that scope. For ambiguous input, clarify before assigning a cap. Do not estimate unknown costs with a model. Display only supported calculations and explain coverage.

Visitors can set an overall limit, category limits, or both. Enforce every stated limit across priced groceries, equipment, dining, experiences and fulfilment. Unused grocery funds cannot override a dining cap. Show spending and remaining funds against each applicable limit. List unpriced expenses separately and mark the total as partial. Ask before changing a limit or relaxing a requirement.

### Optimization priorities

Offer Balanced, Best value, Most convenient and Community first. Advanced controls let visitors adjust affordability, convenience and local participation. Rebalance the weights to total 100%. Every change reruns the solver within the same hard limits and updates the basket, route, supplier split and spending together. Explain what changed or why the same plan still wins. Never add unrequested items to raise local spending.

### Community participation

Rank feasible plans using local sourcing, independent businesses, producer participation, geographic distribution and how concentrated purchases are. Use recorded supplier attributes and consistent reference values for the requested quantities. A higher price alone or a token order split must never improve the ranking. Keep travel and fulfilment costs in the calculation.

Show customers the businesses, producers and communities involved. Report actual spending separately from the ranking and distinguish supplier locations from places the visitor travels to. Test that raising only a supplier’s price cannot improve participation.

### Evaluation checks

Compare equivalent quantities using the same reference values across offers. Keep supplier participation and customer expense separate. Use meaningful supplier shares to prevent token allocations from earning credit. Document normalization, thresholds and preset weights during implementation. No specific coefficients have been approved.

Show the conventional and proposed journeys side by side. Include comparable basket subtotals, fulfilment fees, total outlay, route distance, collection stops, eligible local spending, businesses and communities. Report time saved only when supported by comparable data. Clearly distinguish planned impact from completed transactions.

## Portal responsibilities

| Portal | Navigation | Responsibilities |
| --- | --- | --- |
| Business | Overview, Orders, Catalogue, Fulfilment, Insights | Manage profile, products, prices, stock, availability and capacity. Prepare assigned items, coordinate handoff and track sales and demand. |
| Supply | Overview, Procurement, Recurring orders, Deliveries, Analytics | Compare suppliers and consolidated quotes, manage approval rules, review deliveries, history, costs and sourcing. |

Show one customer order with supplier-specific preparation and collection or delivery details. Distinguish experience bookings from product allocations. Surface supplier status updates in the customer view. Offer consolidated delivery for eligible orders using configured fulfilment data.

## Orders and fulfilment

### Temporary checkout reservations

Browsing and optimization leave stock available. At checkout, recheck inventory and fulfilment capacity across suppliers and hold the complete basket together. If the hold fails, leave no partial reservations. Recalculate alternatives and ask the customer to approve changes to products, price or pickup.

Confirmation converts an active hold into one customer order and its supplier orders exactly once. Cancellation or expiry releases the hold. Preserve the draft for a fresh check. Test two buyers competing for the last unit and confirm that only one can hold it at a time.

### Recurring commercial orders

Each schedule records quantities, frequency, delivery window, spending limits, sourcing rules, allowed substitutions and approval mode. A schedule alone reserves no stock. Recalculate each cycle against current prices, inventory and fulfilment capacity.

- **Review each quote.** Wait for approval, then revalidate at checkout.

- **Automatic ordering.** Require explicit authorization for this schedule. Confirm only if every rule holds. Otherwise pause that cycle, explain the exception and show alternatives for approval.

Test a weekly order with an AED 800 limit. An eligible quote at AED 800 can proceed automatically. AED 801 requires review. Retrying the same cycle must never create a duplicate order.

## Technical blueprint

**Proposed stack.** One repository with a Next.js and TypeScript frontend, a modular Python FastAPI service and a local SQLite database. Use MapLibre with locally available map assets. Keep the model provider, inventory source and routing data replaceable. The user supplied the [RIHLA repository](https://github.com/yaredzb/Rihla) for implementation. Inspect it before finalizing the stack.

**Module boundaries.** Separate discovery, planner, market, itinerary, checkout, impact, Business and Supply screens. Share navigation primitives and design tokens. Keep extraction, matching, routing, procurement, reservations, order processing and analytics in separate backend modules with tests.

### Suggested repository layout

```text
apps/
  web/
    app/             visitor, business and supply routes
    components/      accessible UI, navigation and maps
    features/        discovery, planner, market, itinerary, checkout,
                     impact, supplier and procurement
    hooks/
    services/
    styles/
  api/
    routes/
    schemas/
    intelligence/    extraction, vision, embeddings and explanations
    optimization/    procurement, routing, clustering and alternatives
    commerce/        inventory, holds, orders, bookings and schedules
    analytics/
    database/
    tests/
data/                destinations, products, suppliers and routing
docs/
scripts/
README.md
```

Consider Tailwind CSS with custom tokens and Motion for React. Use Pydantic for contracts, local Sentence Transformers for semantic search, and Pytest, Vitest and Playwright for verification. Keep database access replaceable for a future PostgreSQL migration. Avoid monolithic files and duplicated business logic.

**Data flow.** A journey owns versioned requirements and proposed plans. A supplier offer links a product, unit, price, inventory and capacity to eligible hubs. Route legs connect supported stops. A confirmed order records accepted prices, fees, pickup windows and supplier allocations. Keep schedule cycles and reservations separate from completed sales.

**Decision logic.** Validate model outputs with Pydantic. Use local embeddings to shortlist products and deterministic unit, quantity and preference checks to remove incompatible matches. Group nearby suppliers by reachable hubs. Generate feasible routes from road distances and time windows. Use OR-Tools CP-SAT to choose route, pickups and allocations together in integer fils and minutes. Distinguish a feasible solution from a proven optimum. Test small examples against exhaustive search.

**Business model and reporting.** Show itemized demonstration transaction and fulfilment fees, commissions on completed experiences and commercial service fees. Keep platform revenue separate from supplier sales. Aggregate unmet requests and compare seasonal and recurring activity. Defer forecasting until meaningful history exists.

### Intelligence contract and failure behavior

1. Accept descriptions, images, receipts and manual lists. Extract typed fields for location, dates, group, interests, accessibility, budgets, items, units, quantities, exclusions and preferences. Preserve source evidence. Clarify missing or ambiguous values. A receipt price is historical evidence.
2. Use the local catalogue index to retrieve candidates. Distinguish exact matches, equivalent pack sizes and proposed substitutions. Never silently relax exclusions, change quantities or replace a requested product.
3. Combine eligible supplier-to-hub legs and visitor routes. Check stock, preparation capacity, hub reachability before pickup, opening hours, duration, accessibility, interests and all caps. Exclude disconnected legs. Label modeled travel times. Respect fixed destinations.
4. Return a versioned result with feasibility, item allocations, price sources, fees, route legs, pickup windows, totals, alternatives and reasons. Discard stale responses after edits. Never present a timeout as proof that no solution exists.
5. Give the language model validated results to explain. It cannot select suppliers, invent prices, compute totals or override the solver. Without a connection use labelled manual or saved inputs and deterministic summaries. Preload embeddings, map assets, route matrices and demo data on the local service.
6. Keep supplier records, stock, prices, reference catalogues and sample orders explicitly marked as demo data. Verify real destinations and route coverage. Do not imply actual partnerships, testimonials, profits or verified economic outcomes.

## Deliverables

Provide a runnable modular application, persistent database, replaceable labelled dataset, automated tests, setup scripts and README. Document prerequisites, model configuration, offline preparation, local launch, test commands, demo reset, limitations and a repeatable walkthrough. Include Terms of Service and Privacy Policy. Explain hosted processing of uploads. Keep provider keys server-side.

Use configured demo fees for transactions, consolidated fulfilment, experience commissions and commercial service agreements. Reconcile buyer charges, supplier sales and platform revenue without double-counting. Separate enquiries, unmet demand, quotes and reservations from completed sales. Show activity by category, geography and period with clearly defined seasonal windows.

**Demo limits.** Use labelled sample businesses, prices and orders. Keep live payments, carrier dispatch and production onboarding for a later release. Use role switching for demonstration only. Verify map licensing, preload required assets and test with the internet disconnected.

## Build sequence

1. **Design and working intelligence together.** Establish the mobile design system and Explore screen. Connect the planner to validated extraction, local matching and an initial joint solver. A family can enter a Liwa trip, upload a list and see a calculated basket and route. Verify manual input offline.

2. **Expand joint optimization.** Add constraints, alternative plans and receipt comparison. Change stock, priorities and a farm stop. Confirm the plan stays feasible, fees reconcile and changes appear across the map and basket.

3. **Checkout and Business.** Confirm a multi-supplier order and track each supplier’s progress. Verify reservations, fee breakdown, impact, order history and unmet demand.

4. **Supply.** Run a recurring commercial cycle against the same inventory. Verify manual approval, an authorized order and a blocked exception.

### Signature rehearsal and acceptance checks

| Exercise | Evidence |
| --- | --- |
| Family trip | Describe a three-day camping trip for five from Abu Dhabi to Liwa. Upload a list. Correct one uncertain item and apply overall and category limits. |
| Joint decisions | Add and remove a farm visit. Change quantities, priorities and available stock. Confirm the solver runs again and the route, fees and allocations agree. Include a case where the best plan remains unchanged. |
| Comparison | Upload a partial receipt. Verify unit conversion, historical and sample sources, missing coverage and a case where conventional shopping costs less. |
| Infeasible request | Reduce the budget below the feasible minimum. Show calculated alternatives and require approval. Keep the original request intact. |
| Fulfilment | Test a race for the last unit, expired holds and duplicate confirmation. Confirm a consolidated order. Switch roles and verify each supplier sees only its allocation. |
| Economic reporting | Reconcile local spending by supplier, category and community. Verify a price increase or tiny split alone never improves participation. |
| Commercial cycle | Demonstrate a review-only quote, a preauthorized order within rules and a paused exception. Retry the same cycle without duplication. |
| Resilience | Disconnect the internet, use manual input, change stock, recompute and confirm an order. Verify persistence after restart and exercise mobile and desktop navigation. |

All example budgets, products and prices in this plan are illustrative fixtures. The running demo must calculate results from its current inputs.

5. **Demo rehearsal.** Review mobile and desktop layouts, run the Liwa scenario offline and online, and verify setup from the README.

## Remaining verification

No decisions remain open for the MVP. Before demo rehearsal, verify hosted model credentials, road coverage and local model speed.
