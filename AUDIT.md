# RIHLA audit

Independent audit of the RIHLA hackathon build (Tatweer Hackathon · Track 2 · Community), 15 December 2026. No application code was changed. Evidence comes from reading every source file, the pytest suite (11 passing), Playwright screenshots of every screen at 1440 × 900 and 390 × 844, ten scripted end-to-end journeys and targeted solver experiments. All runs used an isolated server on port 8131 with its own database, so the demo database on 8010 was not touched.

As requested, this audit is **weighted toward the visual experience, completeness and regional authenticity**. The optimizer is still examined honestly because judges will probe it.

Screenshots: [audit/screens](audit/screens). Scripts and raw results stay outside the repository.

---

## 1. Executive summary

RIHLA already looks more considered than a typical hackathon build. Its strengths:

- A disciplined garnet/opal/ink/pearl identity.
- Editorial serif headings and restrained layouts.
- A working end-to-end loop: plan → optimize → reserve → confirm → supplier fulfilment → recurring procurement.
- Real transactional care: holds, expiry, race protection, idempotent confirmation.

The checkout and fulfilment core is solid.

**What holds it back is breadth and story, not the core loop.**

1. **Al Dhafra appears small and generic.** The app has 7 places, 8 routing nodes, 9 products and 8 fictional suppliers. It leaves out the region's signature assets: Sir Bani Yas Island, Qasr Al Sarab, Delma Island, the Liwa forts, Ghayathi and Sila, the Al Dhafra Festival, the Liwa International Festival, the dates auction, Sidr/Samar honey and Sadu/Talli crafts. Judges from Abu Dhabi will notice.
2. **The journey screen is a long form, not an experience.** On mobile the plan, map and basket sit more than 4,000 px below the inputs (page height 5,663 px). The map, itinerary and impact are present but small and static, so the "commerce, mobility and community optimized together" story is hard to *see*.
3. **The priority presets behave like a switch, not a dial.** Balanced and Community first return the **identical** plan. Best value and Most convenient both return a chain-only basket. Judges who press the buttons will see two outcomes, not four. **Fixed 15 Dec 2026:** goals are now normalized per trip (see §6.4 update), and the four presets give four distinct plans on the sample trip.
4. **The year-round opportunity is told only in Supply,** which looks like an admin form. Seasonality, festivals and producers are missing from the visitor side, where judges spend most of their time.

With about 3–4 focused days on content, the Explore storytelling, the journey layout and visualizing the optimizer's trade-offs, this can look like a commercial product.

---

## 2. Scorecard

| Category | Score /10 | One-line rationale |
| --- | --- | --- |
| Implementation completeness | **6.0** | Every plan pillar exists, but several are thin: plan comparison, "explain what changed", the map, Supply analytics. |
| AI architecture | **4.5** | Hosted extraction is properly validated. The offline path is regex plus top-3 embeddings with no "no match" threshold. The explanation adds little. |
| Optimization engine | **5.5** | A correct CP-SAT model with hard limits that are really enforced. Weights behave as steps, token splits still happen, routing isn't optimized jointly, coefficients are arbitrary. |
| Data integrity & regional authenticity | **4.0** | Coordinates and OSRM times are plausible and well labelled. Coverage of the region is thin, and suppliers and prices are invented. |
| UI/UX & visual design | **6.5** | Strong typography and palette. The journey screen and portals are form-heavy and the map is weak. Mobile information architecture needs work. |
| End-to-end functionality | **7.5** | 9 of 10 journeys behave correctly. Defects are on the edges (500 errors, a misleading split option). |
| Architecture & maintainability | **5.0** | Small, readable modules. `any` everywhere in the UI, the whole database stored as one JSON blob, no frontend tests, inconsistent formatting. |
| Hackathon readiness | **6.5** | Demo-able today. Needs regional depth and a visual "wow" moment to stand out. |

---

## 3. Requirements traceability (implementation.md)

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Cinematic, mobile-first Explore | Partial | The hero slider looks good. Below it is a single 7-card grid, with no editorial sections, seasons, producers or curated trips. |
| Interactive map | Superficial | A static SVG with town dots. The plan called for MapLibre. The coastline is clipped at the edges, labels overlap on mobile, and no suppliers, hubs or legend are shown. |
| Living journey (one draft, everything updates together) | Fully | One persisted draft drives route, basket and spend. |
| Explain meaningful changes after recalculation | Missing | Results re-render with no "what changed". A skeleton replaces the previous plan on every edit. |
| Curated regional network | Partial | 5 origins and 5 destinations. Missing Ghayathi, Sila, Delma, Sir Bani Yas, Qasr Al Sarab and Hameem. |
| Hybrid AI with offline resilience | Partial | See §5. |
| Customer-approved alternatives | Partial | Budget relaxation and the dates↔rutab swap work. Alternatives don't state *which* requirement changes, and there is no comparison table. |
| Intelligent hybrid collection | Incorrect in one case | Under Community first, "Hub + farm visit" silently moves the hub to Al Mirfa: **+96 km and +77 min to save AED 0.46** (§6.4). |
| Receipt & catalogue comparison | Partial | Works, but the "conventional" side uses invented reference prices, so "AED 28.88 less with RIHLA" is not evidence. |
| Local spending by business/category/community | Fully | Correctly excludes fees and visits, with an honest disclaimer. |
| Four priorities plus custom sliders | Superficial | Sliders rebalance correctly, but outcomes are a step function (§6.3). |
| Three portals, one backend | Fully | Role switcher, shared state. |
| Business: inventory, fulfilment, sales, unmet demand | Partial | Works. No overview KPIs, no product imagery, no low-stock alerts. Unmet demand is network-wide. |
| Supply: quotes, schedules, approval, spend review | Partial | Cycles, approval and the auto-limit work. No analytics, no substitution rules, missed cycles must be skipped one at a time. |
| Holds, expiry, race, exactly-once confirmation | Fully | Verified in §4 (J6, J7). |
| Recurring AED 800 boundary rule | Fully | An exact-limit automatic cycle ordered (J9b). AED 1 over was blocked. |
| Business model: fees, commission, seasonal windows | Partial | Fees and commission are shown. Seasonality is two hard-coded month buckets. |
| Accessibility: focus, reduced motion, non-colour cues | Partial | Labels are good. Dialogs (except the profile editor) lack focus trap and Escape. The map uses `role="img"` around buttons. |
| Skeleton, empty and recoverable error states | Partial | The Profile empty states are good. The API-down state is a bare line of text below the fold. |
| Privacy, Terms, README, setup, tests | Fully | Present. The legal pages are a single paragraph. |
| Arabic / bilingual | Not in plan | Strongly recommended for a UAE audience (§8). |

---

## 4. End-to-end journeys: actual results

Isolated server, no OpenAI key, results recorded from API responses and screenshots.

| # | Journey | Result | Notes |
| --- | --- | --- | --- |
| J1 | Family of 5, Abu Dhabi → Liwa, sample list | ✅ AED 801.12, 4 suppliers, hub Madinat Zayed, 234 km, 0.42 s, proven optimal | Meals are split 4 + 1 across two kitchens (see §6.5). |
| J2 | Budget AED 100 | ✅ "Check spending limits", lowest feasible AED 748 offered | Accepting switches to Best value, which is **100% chain**, so local spend drops from AED 574 to 0. The UI does not warn about this trade-off. |
| J3 | Change priorities | ⚠️ Balanced = Community first (identical plan). Best value ≈ Most convenient (chain only) | Two visible outcomes from four presets. |
| J4 | Add / remove farm | ⚠️ The split option appears and disappears correctly, but the split route detours via Al Mirfa | AED 0.46 cheaper, 77 min and 96 km longer, presented neutrally. |
| J5 | All Khalas sellers out of stock | ✅ Shortage detected, Rutab substitution offered (AED 805.70), unmet demand recorded | Works as designed. |
| J6 | Two buyers compete for the last tent | ✅ The second hold is rejected (409). Stock returns after release | Correct. |
| J7 | Multi-supplier checkout & fulfilment | ✅ 4 suppliers plus host, duplicate confirmation returns the same order, all reach Completed | `/api/advance` with an unknown order or supplier returns **500 Internal Server Error**, and the UI shows a JSON parse error. |
| J8 | Recurring manual approval | ✅ One order. A second approve did not duplicate it. Next date +7 days | Correct. |
| J9 | Automatic order over its AED 1 limit | ✅ Blocked with a review message, 0 orders. Exact limit → 1 order | Correct. |
| J10 | No internet / no key | ✅ Text parsing works offline. An image is rejected with a clear message. The UI loads no external assets | "camel milk" is matched to **Arabic coffee** (score 0.43) with no "not in catalogue" outcome. |

Also verified: no horizontal overflow on any screen at 390 px, and no console errors apart from the API failures I injected on purpose.

---

## 5. AI architecture (brief)

- **Hosted extraction** uses `responses.parse` with a strict Pydantic schema, treats uploads as data, and requires user review before anything is applied. This is good and defensible.
- **The offline parser** is a regex splitter. It handles the sample text and little more: no exclusions, dates or category budgets.
- **Embeddings**: MiniLM over 9 product descriptions. `matches()` always returns the top 3 ([intelligence.py:43](api/intelligence.py:43)) with no similarity threshold, so unsupported items are confidently mapped to something wrong (camel milk → coffee).
- **Substitution** is a hard-coded `dates ↔ rutab` dictionary in the solver, not learned or attribute-based.
- **The explanation** is a two-sentence LLM paraphrase of numbers the UI already shows. Low value. It would be stronger generated *deterministically* from plan differences ("Community first adds AED 53 and three family businesses in two communities").
- **Verdict:** hybrid in structure, light in substance. The most visible upgrade is a "not in our catalogue yet → record as unmet demand" path, which also feeds the Business insights story.

---

## 6. Optimization engine

### 6.1 What is genuinely good
- One CP-SAT model per candidate hub, in integer fils, with **hard** budget, category caps, stock, capacity, supplier locks and accessibility constraints. The budget can never be exceeded.
- Feasibility is honestly reported as optimal or feasible, and a timeout raises an error rather than claiming infeasibility.
- Participation is valued at **reference prices**, so raising a supplier's price cannot raise its participation score. This matches the plan's anti-gaming requirement.
- The existing test compares Best value against brute-force enumeration.

### 6.2 Structural limits judges may challenge
- **Mobility is not optimized jointly.** For each hub, `itinerary()` picks the shortest-distance stop order *before* the solver runs ([routing.py](api/routing.py)). The solver then only chooses suppliers. Convenience affects hub choice and supplier count (5 min each), nothing else. "Commerce, mobility and community optimized together" is really **4 hubs × (fixed route + allocation model)**, and the presentation should say so.
- **Visitors never travel to suppliers** except the palm farm. Every other supplier "dispatches" to the hub at a fee of AED 2 + 6 fils/min. So geographic spread costs the visitor a few dirhams and no time, which makes community-first almost free.
- **Arbitrary coefficients**: `(cost·10+1)·total + ease·effort·max(20, 3·base) − community·participation·120` ([solver.py:93-95](api/solver.py:93)), farm/family ×6 vs grocer ×4, a 10% "meaningful share" threshold, a 50% concentration cap, a 125-minute dispatch limit ([solver.py:33](api/solver.py:33)). None are calibrated or justified on screen.
- **Routing enumerates permutations.** Fine for 8 nodes, but it won't scale past ~10. Real coverage of Al Dhafra (20+ nodes) needs a different routing method.

### 6.3 Weights behave as a step function (reproducible)
Sweeping community weight 0→100 with the remainder on cost:

| Community weight | Plan |
| --- | --- |
| 0–5 | Chain only |
| 10–20 | 3 local suppliers |
| 25–35 | 4 local suppliers |
| **40–100** | **identical** 4-supplier plan |

Sweeping convenience 0→100 only switches the hub from Madinat Zayed to Liwa at 40, and the basket stays chain-only. **Balanced (40/30/30) and Community first (0/0/100) give the same plan.** Fix: normalize each term by its range across the candidate set (for example, the cheapest and most local feasible plans), or show a frontier of 3–4 distinct plans rather than presets.

**Update (15 Dec 2026), fixed.** For each trip the solver first finds the best plan for price, effort and community separately. The spread between those plans scales each goal to 0–1 before the weights apply. Sample family trip now: Best value AED 748 (chain, 0% local) · Most convenient AED 750.10 (pickup Liwa, 2 min shorter) · Balanced AED 758.90 (local meals, 29% local) · Community first AED 803.12 (4 local suppliers, 100% local). Community weight 0→100 now raises local spend step by step. Tests: `test_presets_give_distinct_plans`, `test_more_community_weight_never_lowers_local_spend`. When the cheapest plan is also the quickest (for example a festival weekend trip), those two presets honestly coincide and the studio groups them on one card.

### 6.4 Misleading "Hub + farm visit" (P0)
Same sample, Community first, farm pickup:
- Single pickup: hub Madinat Zayed, route 0→2→6→3, 234 km, AED 801.12.
- Hub + farm: **hub moves to Al Mirfa**, route 0→1→6→3, **330 km, +77 min**, AED 800.66.

The UI calls this "The farm is on your route… AED 0.46 less · 77 min change". The split candidate is chosen by score, and with ease = 0 time is free. Either constrain the split option to the single-pickup hub or present it as a distinct route.

### 6.5 Token splits still happen
- The sample splits 5 meals as **4 + 1** across two kitchens.
- 1 kg dates + 40 water (Community first) allocates water as **2 / 33 / 5 across three suppliers**.

The 10% threshold is measured on the *whole basket*, so small slices still earn "meaningful share" credit when bundled with another item. This contradicts the plan's "a token order split must never improve the ranking". Fix: a minimum quantity per supplier line (for example, at least 25% of that line) or a per-supplier fixed handling cost in the objective.

### 6.6 Smaller algorithmic issues
- [routing.py:46](api/routing.py:46) allows the last arrival until 20:00 (`+720`) although the UI says visits end by 18:00.
- [results.tsx:81](web/app/results.tsx:81) can print a negative "min change".
- Basket-level reference value treats a rental tent (AED 340) the same as consumables, so one tent purchase dominates "participation".

### 6.7 How to make it *more* innovative without a rewrite
1. **Show a Pareto frontier**: Cheapest, Most local and Fastest plans as three cards, each with deltas (AED, minutes, AED local, communities). This is the single best visual for judges.
2. **Make suppliers a route choice**: let the solver decide "visit this producer on the way" vs "consolidate at a hub", using the existing road matrix.
3. **Community score as a visible formula**: a small "how this is scored" drawer listing the weights, so the arbitrary coefficients become transparent, adjustable assumptions.

---

## 7. Data integrity & regional authenticity

**Correct or plausible:** town coordinates (Mirfa 24.10 N 53.49 E, Ruwais 24.11 N 52.73 E, Madinat Zayed 23.65 N 53.70 E, Liwa 23.14 N 53.79 E) and OSRM times (Abu Dhabi → Liwa 2 h 12 m, 225 km). Attribution and "demo" labelling are exemplary.

**Weak:**
- 7 places, 4 of which are simply towns.
- 8 suppliers, all invented, with round prices.
- The "conventional" comparison relies on invented reference prices.
- "Liwa farms" is an arbitrary point.
- The Tel Moreeb coordinate should be checked against the official dune location.

**Before a pilot:** real supplier onboarding, licensed price benchmarks (receipts or a retailer feed), opening hours, verified step-free access, and the summer heat and seasonality constraints.

### 7.1 Regional content to add (researched, verify before publishing)

| Add | Where | Type / story | Season / note |
| --- | --- | --- | --- |
| **Sir Bani Yas Island** | Off Jebel Dhanna | Arabian Wildlife Park, free-roaming Arabian oryx; 7th-century Christian monastery site | Ferry from Jebel Dhanna |
| **Qasr Al Sarab** | Near Liwa | Fort-style desert resort, stargazing, fat-bike and dune activities | Oct–Apr |
| **Liwa forts trail** | Liwa crescent | Mezaira'a, Qutuf, Dhafeer (murabba, free), Al Jabbana, Attab, Maria Al Gharbiyah forts; many restored in the 1980s | Year-round, mornings in summer |
| **Al Dhafra Fort** | Liwa | Introductory museum for the forts and watchtowers, community events | |
| **Moreeb Dune / Liwa International Festival** | Tal Moreeb | One of the world's tallest dunes; winter festival with races, camping, New Year | Mid-Dec → early Jan |
| **Al Dhafra Festival** | Madinat Zayed | Camel mazayna, heritage market, Sadu/Talli crafts; 20th edition finale 12–19 Dec 2026 | 27 Oct → Jan |
| **Al Dhafra Dates Festival & Auction** | Madinat Zayed | Khalas, Khenaizi, Fard, Dabbas competitions; Honey Village | October (2025: 17–26 Oct) |
| **Liwa Date Festival** | Liwa | Harvest celebration (historic July edition) | Summer, check current edition |
| **Al Mirfa coast** | Al Mirfa | Fishing town, beach, watersports festival, dolphin watching | Spring |
| **Delma Island** | ~30 km offshore | Pearling heritage, historic houses | Ferry |
| **Ghayathi, Sila** | West | Add as towns for western coverage | |

**New product categories** (with real regional anchors): Khenaizi / Fard / Lulu dates (seasonal Rutab June–August), Sidr and Samar honey, Sadu weaving and Talli embroidery (crafts), palm-frond weaving, fresh Gulf fish at Mirfa, camel milk products (UAE-wide, don't claim they come from Al Dhafra).

**Context figures** for an "About the region" band: Al Dhafra is the largest and least densely populated region of Abu Dhabi (~9 people/km²). Main towns: Madinat Zayed, Mirfa, Ghayathi, Liwa, Ruwais, Sila, Delma. It is an important agricultural area, with fishing and pearling heritage. Population estimates range from ~284k to ~334k depending on year and source, so quote cautiously.

Sources: [Visit Abu Dhabi – Al Dhafra](https://www.visitabudhabi.ae/en/where-to-go/regions/al-dhafra), [Abu Dhabi Media Office – Al Dhafra attractions](https://www.mediaoffice.abudhabi/en/topic/attraction-in-al-dhafra-region/), [WAM – 20th Al Dhafra Festival](https://www.wam.ae/en/article/c132qw2-under-patronage-uae-president-20th-dhafra-festival), [Media Office – Liwa International Festival 2026](https://www.mediaoffice.abudhabi/en/tourism/under-the-patronage-of-hamdan-bin-zayed-liwa-international-festival-2026-liwa-2026-to-take-place-in-al-dhafra-region/), [WAM – Dates Festival & Auction](https://www.wam.ae/en/article/blywk7y-dhafra-dates-festival-auction-launch-october), [Gulf News – Dates festival, honey](https://gulfnews.com/uae/people/emirati-heritage-on-display-at-dhafra-date-festival-1.500313140), [Abu Dhabi Culture – Liwa Oasis](https://abudhabiculture.ae/en/cultural-heritage/tangible/cultural-landscapes-and-oases/liwa-oasis), [Google Arts & Culture – Castles and Towers in Al Dhafra](https://artsandculture.google.com/story/lQUxJ-GsCsb9tw), [Wikipedia – Al Dhafra](https://en.wikipedia.org/wiki/Al_Dhafra,_Abu_Dhabi), [Khaleej Times – Mirfa watersports](https://khaleejtimes.com/article/abu-dhabis-mirfa-comes-alive-with-watersports-festival?amp=1).

---

## 8. UI/UX and visual design (main focus)

### 8.1 What already works
- The identity is coherent: Bodoni Moda display, DM Sans UI, garnet action bar, opal inverse button, pearl background, fine rules. No glass, gradients or generic SaaS look.
- The Explore hero is cinematic and its photography is consistent ([desktop-explore-full](audit/screens/desktop-explore-full.jpg)).
- The new Profile (cover, monogram, sections, travel preferences, impact teaser) is the most "product-grade" screen ([mobile-profile-after-order](audit/screens/mobile-profile-after-order.jpg)).
- Honest microcopy everywhere ("Demo checkout · No payment").

### 8.2 Findings by screen

**Explore** ([desktop](audit/screens/desktop-explore-full.jpg), [mobile](audit/screens/mobile-explore-full.jpg))
- After the hero, the page is one grid of 7 cards with an orphaned 3-card row, then the footer. There is no reason to scroll and nothing that says *Al Dhafra* beyond names.
- The Al Mirfa card reuses the hero image. On light skies the nav labels ("Profile" over the sail) lose contrast; a subtle top scrim would fix it.
- The map view is a small static island of dots, with clipped coastline polygons and colliding labels on mobile ([mobile-explore-map](audit/screens/mobile-explore-map.jpg)).
- The place detail is a small modal with one image and one sentence ([desktop-place-dialog](audit/screens/desktop-place-dialog.jpg)).

**Market** ([mobile](audit/screens/mobile-market.jpg))
- A clean, uniform product grid, but it reads like a stock catalogue: no producers, no provenance, no season.
- "From AED 26 · Compare suppliers" opens an unstyled list in which the chain is the cheapest offer, which quietly undermines the mission.

**Journey** ([desktop](audit/screens/desktop-journey-community.jpg), [mobile](audit/screens/mobile-journey-sample.jpg))
- This is the heart of the pitch, but it is a two-column form. On mobile the results begin after ~3,000 px.
- The map is small and its legs are straight lines. Pickups and visits share one style, and supplier origins are invisible, so the *community distribution* (the product's core idea) is never drawn.
- Priority presets give no feedback on what changed.
- Collection reads "AED 0.46 less · 77 min change" with equal visual weight for both options.
- The impact bars are thin, single-colour and placed last.
- The infeasible state leaves the right column mostly empty ([desktop-journey-infeasible](audit/screens/desktop-journey-infeasible.jpg)).
- When the API fails, the error is a line of text out of view ([mobile-journey-api-down](audit/screens/mobile-journey-api-down.jpg)).

**Checkout** ([mobile](audit/screens/mobile-checkout.jpg))
- Functional, but on mobile the prices wrap ("AED / 128").
- No supplier grouping, no pickup point per supplier, no countdown visual, no handoff code.

**Profile**: good. Add order tracking as a per-supplier stepper and an "impact passport" of communities supported.

**Business** ([desktop](audit/screens/desktop-business.jpg))
- Reads as an admin form: one huge "Received" heading, three Save buttons, no product imagery, no KPIs, no trend.
- The header nav items (Overview/Orders/Catalogue/Insights) only scroll the page.

**Supply** ([mobile](audit/screens/mobile-supply.jpg))
- Reuses the visitor planner almost verbatim. The empty quote still says "Choose a stop or item".
- Schedules are text blocks with no calendar, approval inbox or spend chart.

**Accessibility**
- Explore detail and Checkout dialogs lack focus trap and Escape.
- The map's `role="img"` ([atlas.tsx:19](web/app/atlas.tsx:19)) hides its buttons from screen readers.
- Supplier type is conveyed only by text; add an icon or badge.

### 8.3 Holistic visual roadmap (what to add)

**A. Make Explore a regional magazine** (highest visual return)
1. **Sub-region chapters** under the hero: *The Coast* (Mirfa, Ruwais, Jebel Dhanna, Sir Bani Yas, Delma) · *The Oasis* (Liwa crescent, forts, farms) · *The Sands* (Moreeb, Qasr Al Sarab, camps) · *The Heartland* (Madinat Zayed, Ghayathi). Each gets one full-bleed image, three lines of copy and 3–4 places.
2. **"This season in Al Dhafra"** strip: a horizontal calendar of real events with date chips (Al Dhafra Festival · Liwa International Festival · Dates Festival & Auction · Mirfa watersports), each with "Add to journey". It directly demonstrates year-round demand.
3. **"Meet the makers"**: 3–4 producer portraits (date grower, family kitchen, Sadu weaver, beekeeper), each linking to their Market items. Label them clearly as illustrative.
4. **Curated journeys**: *A day in Liwa* · *Coast to dunes, 3 days* · *Festival weekend in Madinat Zayed*. Each card shows route sparkline, AED estimate and "Load into planner".
5. **Region facts band**: distance from Abu Dhabi, best months, heat advisory, population density, in large Bodoni numerals.
6. **Place detail as a full sheet**: gallery, best time, duration, step-free, what to bring, nearby producers, "Pairs well with", mini-map.

**B. Turn the Journey screen into a guided studio**
1. Three steps with a progress rail: **Describe → Shape → Review**. Collapse finished steps.
2. **Sticky plan bar** (mobile bottom sheet, desktop right rail): total, local AED, km, minutes and a "View plan" button. It updates live with a small animated delta (+AED 12, +1 community).
3. **Plan comparison cards** (the frontier from §6.7): Cheapest · Balanced · Most local, with deltas and a mini community map on each. This becomes the signature visual.
4. **Large atlas**: road-following polylines, numbered stops, distinct markers for visit / pickup / farm handoff, and thin "spokes" from each supplier town to the hub showing where the money goes. Add a legend and sand-tone land with subtle dune hatching.
5. **Itinerary timeline**: vertical, day separators, icons, times, and "collect 2 kg dates from Oasis Growers" lines.
6. **"What changed" toast** after every recalculation, generated deterministically.
7. **Infeasible state as a designed card**: the conflict, then 2–3 option cards ("Raise budget to AED 748 · local AED 0" vs "Drop tent · AED 481 · local AED 254").
8. **Impact as a visual**: a stacked bar or small multiples by community, coloured with the palette, plus non-colour labels.

**C. Checkout and handoff**: a receipt-style sheet grouped by supplier and pickup, a countdown ring, and after confirmation a **handoff pass** (QR or short code per supplier) that the Business portal "scans" to mark Completed. This makes the fulfilment demo tangible.

**D. Business studio**
- KPI header: today's orders, ready for handoff, sales this season, low stock.
- Orders as a Received / Preparing / Ready **board**.
- Product rows with thumbnails and inline steppers.
- A demand chart by month highlighting festival peaks.
- Unmet requests as an "Opportunity" card ("12 requests for camel milk this month").

**E. Supply desk**
- A procurement dashboard: next deliveries calendar, approval inbox, spend vs limit gauge, spend by community.
- A side-by-side quote comparison.
- Language for its users: restaurants, camps and work crews.

**F. Global polish**
- **Bilingual touches**: an Arabic wordmark (رحلة), Arabic place names under English ones, and later an RTL toggle.
- Supplier-type badges (Farm · Family · Grocer · Chain) with icon and text.
- Header scrim over light photography, and a richer footer (region, sources, attribution).
- Illustrated empty states in the palette, plus skeletons for every async block, not only the plan.
- `prefers-reduced-motion` respected. Restrained transitions (sheet slide, delta fade).
- New original images for the added places, in the same photographic grade, labelled illustrative. Compress all images to WebP (the current PNGs are 2–3 MB each).

---

## 9. Architecture & maintainability (brief)

- **Good:** small modules, clear backend split (catalog, routing, solver, store, supply, intelligence), immediate SQLite transaction locking.
- **Debt:**
  - The whole database is one JSON row, so every request rewrites everything.
  - The context object passed to all screens is typed `any`.
  - No frontend tests.
  - The Profile files are minified one-liners.
  - `next()` without a default raises unhandled errors ([main.py:130](api/main.py:130), [main.py:137](api/main.py:137), [main.py:167](api/main.py:167), [store.py:80](api/store.py:80)), and `api()` assumes a JSON error body.
  - The `JSON.parse` of local storage has no guard ([page.tsx:58](web/app/page.tsx:58)).
  - No access control between portals (documented as acceptable for the demo).
  - The folder is not a git repository yet.
- **Fixed since my first pass:** `profile.css` now exists and the export was rebuilt at 21:11.

---

## 10. Defects by priority

| P | Defect | Location |
| --- | --- | --- |
| P0 | "Hub + farm visit" can silently change hub and add 96 km / 77 min while shown as a small saving | [solver.py](api/solver.py) `plan()` split selection; [results.tsx:81](web/app/results.tsx:81) |
| P0 | Unknown order/vendor/schedule → 500, UI shows a JSON parse error | [main.py:130](api/main.py:130), [main.py:167](api/main.py:167), [store.py:80](api/store.py:80), [shared.tsx](web/app/shared.tsx) `api()` |
| P1 | Balanced ≡ Community first; Best value ≈ Most convenient | [solver.py:93](api/solver.py:93) objective scaling |
| P1 | ~~Token splits earn community credit (4+1 meals, 2/33/5 water)~~ Fixed: a supplier now takes at least a quarter of a line, or its whole stock (`test_no_token_splits`) | [solver.py](api/solver.py) |
| P1 | Semantic match has no rejection threshold (camel milk → coffee) | [intelligence.py:43](api/intelligence.py:43) |
| P1 | Mobile journey results ~3,000 px below inputs; API error hidden | [planner.tsx](web/app/planner.tsx) |
| P1 | Corrupted local storage breaks the app | [page.tsx:58](web/app/page.tsx:58) |
| P2 | Map: clipped coastline, overlapping labels, `role="img"` around buttons | [atlas.tsx](web/app/atlas.tsx) |
| P2 | Accepting revised limits drops local spend to 0 without saying so | [planner.tsx](web/app/planner.tsx) alternative block |
| P2 | Day-end allows 20:00 vs stated 18:00 | [routing.py:46](api/routing.py:46) |
| P2 | Supply empty state mentions stops; Business nav only scrolls | [results.tsx](web/app/results.tsx), [page.tsx](web/app/page.tsx) |
| P3 | Missed schedule cycles require repeated Skip | [supply.py](api/supply.py) |

---

## 11. Prioritized roadmap with effort

| P | Item | Effort |
| --- | --- | --- |
| P0 | Fix the split-route option and the 500s plus safe `api()` errors | 0.5 day |
| P1 | **Regional content pack**: 8–10 new places, 4 towns, event calendar, 6 products (dates varieties, honey, crafts, fish), 4 producers; extend the road matrix via OSRM | 1.5 days |
| P1 | **Explore magazine**: sub-region chapters, season strip, makers, curated journeys, full place sheet | 1.5 days |
| P1 | **Journey studio**: steps, sticky plan bar, plan comparison cards, "what changed" | 2 days |
| P1 | Objective normalization plus minimum-share rule, so the presets produce distinct plans | 1 day |
| P2 | Atlas upgrade (MapLibre with local tiles, or a refined SVG with supplier spokes, legend and numbered stops) | 1–1.5 days |
| P2 | Checkout handoff pass plus Business board and KPIs | 1 day |
| P2 | Supply dashboard (calendar, approval inbox, spend charts) | 1 day |
| P2 | Accessibility pass on dialogs and map, WebP images | 0.5 day |
| P3 | Arabic/RTL, frontend tests, typed context, normalized database tables | 2–3 days |

---

## 12. Hackathon judging perspective

- **Genuinely innovative:** one model that allocates a tourist's basket across independent suppliers under hard budgets *and* credits community distribution, with stock-safe reservations reused for B2B recurring procurement. This fits "From Visitors to Opportunity" well.
- **Will impress:** the polished identity, real OSRM data, honest demo labelling, the race-condition and exactly-once handling, and the automatic order blocked by its limit.
- **Looks superficial:** four priority buttons with two outcomes, a static dot map, 7 places for a region the size of a small country, invented "conventional" prices behind a savings claim, and a form-like Business portal.
- **Challengeable claims:**
  - "Optimized together": routing is fixed per hub.
  - "AED X less with RIHLA": the benchmark prices are invented.
  - "N supplier communities": goods are collected at one hub.
  - The community scoring coefficients.
- **Year-round opportunity:** asserted through Supply but not *shown*. Add the season calendar on Explore, festival peaks in Business insights, and a Supply persona (desert camp restocking weekly in winter, restaurant buying dates year-round).
- **Five highest-impact changes:**
  1. Regional content and event calendar.
  2. Plan comparison cards with a community map.
  3. Journey studio layout with a sticky plan bar.
  4. Fix the presets and split route.
  5. Handoff pass plus the Business board.
- **Live demo script (4 min):**
  1. Explore the season strip and choose "Festival weekend in Madinat Zayed".
  2. Paste a family list.
  3. Show three plan cards; pick Most local and watch the spokes light up.
  4. Drop the budget to force a trade-off card.
  5. Check out and show the handoff pass.
  6. Switch to Business: scan, Completed, see the festival peak in demand.
  7. Switch to Supply: the desert camp's weekly order is blocked by its limit, approved, and the year-round chart updates.
