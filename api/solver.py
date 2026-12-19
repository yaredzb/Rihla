"""Joint basket, pickup and itinerary selection with CP-SAT.

Three goals are traded off: total cost (fils), effort (minutes of travel and
handoffs) and community participation (reference value placed with independent
suppliers). Their natural units differ by orders of magnitude, so each trip is
first solved for every goal alone. The best and worst values seen across those
anchor plans give each goal a 0–1 range, and the user's priority weights apply
to those normalized scores. This keeps every preset meaningful whatever the
basket size.
"""

import json
from collections import defaultdict
from threading import Lock

from ortools.sat.python import cp_model as cp

from .catalog import places, products
from .routing import itinerary, leg
from .schedule import schedule

SCALE = 1_000_000  # integer resolution for normalized objective weights
SHARE = 4  # a supplier taking part of a line takes at least 1/SHARE of it


def reference(t, vendors):
    """Reference value per pack in AED, independent of the winning price."""
    out = {}
    for x in t.lines:
        ref = products[x.item]["ref"]
        if not ref:
            offers = [v["prices"][x.item] for v in vendors if x.item in v["prices"]]
            ref = max(offers, default=10000)
        out[x.item] = max(1, ref // 100)
    return out


def build(t, vendors, hub, direct):
    """Constraint model for one pickup hub. Returns the model and its goals."""
    route = itinerary(t, hub, direct=direct)
    if not route:
        return
    m = cp.CpModel()
    amounts = defaultdict(list)
    groups = defaultdict(list)
    spend = defaultdict(int)
    rows = []
    logistics = 0
    participation = 0
    units = sum(x.qty for x in t.lines)
    factors = reference(t, vendors)
    base = max(1, sum(factors[x.item] * x.qty for x in t.lines))
    active = []
    for v in vendors if units else []:
        local = v["kind"] != "Chain"
        if t.localOnly and not local:
            continue
        farm = direct and v["id"] == "palm"
        travel = leg(v["town"], hub)
        # Dispatch starts at 06:00. Allow 20 minutes for preparation.
        arrival = route["times"][route["nodes"].index(hub)] if hub is not None else 0
        if not farm and (not travel or travel[0] > min(125, arrival + 100)):
            continue
        entries = []
        for line in t.lines:
            k = line.item
            if k not in v["prices"] or (line.vendor and v["id"] != line.vendor):
                continue
            most = min(line.qty, v["stock"][k])
            if most <= 0:
                continue
            q = m.new_int_var(0, most, v["id"] + k)
            # No token slices: a supplier takes a real share of a line, or
            # everything it has in stock when that is smaller.
            used = m.new_bool_var(v["id"] + k + "_used")
            least = min(most, max(1, -(-line.qty // SHARE)))
            m.add(q >= least * used)
            m.add(q <= most * used)
            amounts[k].append(q)
            spend[products[k]["category"]] += q * v["prices"][k]
            entries.append((q, factors[k]))
            rows.append((q, k, v, 6 if farm else hub))
        if not entries:
            continue
        on = m.new_bool_var(v["id"])
        count = sum(q for q, _ in entries)
        m.add(count <= v["capacity"] * on)
        m.add(count >= on)
        if farm:
            m.add(on == 1)
        active.append(on)
        logistics += on * (0 if farm else 200 + travel[0] * 6)
        if local:
            value = sum(q * f for q, f in entries)
            participation += value * (6 if v["kind"] in ["Farm", "Family"] else 4)
            meaningful = m.new_bool_var("share")
            threshold = max(2, (base + 9) // 10)
            m.add(value >= threshold * meaningful)
            m.add(value < threshold).only_enforce_if(meaningful.Not())
            groups[v["town"]].append(meaningful)
            cap = m.new_int_var(0, base, "balanced")
            m.add_min_equality(cap, [value, base // 2])
            credit = m.new_int_var(0, base, "share_credit")
            m.add(credit == cap).only_enforce_if(meaningful)
            m.add(credit == 0).only_enforce_if(meaningful.Not())
            participation += meaningful * max(1, base // 5) + credit
    if direct and not any(v["id"] == "palm" for _, _, v, _ in rows):
        return
    if direct:
        m.add(sum(active) >= 2)
    for shares in groups.values():
        reached = m.new_bool_var("community")
        m.add_max_equality(reached, shares)
        participation += reached * max(1, base // 4)
    for x in t.lines:
        m.add(sum(amounts[x.item]) == x.qty)
    spend["Experiences"] = sum(places[k]["price"] for k in t.stops) * t.people
    service = (500 if t.delivery else 200) if units else 0
    spend["Fulfilment"] = (
        service + logistics + ((1800 if t.delivery else 500) if units else 0)
    )
    total = sum(spend.values())
    for key, limit in t.caps.items():
        m.add(spend[key] <= limit)
    if t.budget:
        m.add(total <= t.budget)
    effort = route["minutes"] + sum(active) * 5 + direct * 12
    return dict(
        m=m,
        rows=rows,
        route=route,
        hub=hub,
        direct=direct,
        total=total,
        effort=effort,
        community=participation,
        spend=spend,
        service=service,
    )


def run(b, objective):
    m = b["m"]
    m.minimize(objective)
    solver = cp.CpSolver()
    solver.parameters.num_search_workers = 1
    solver.parameters.max_time_in_seconds = 1.0
    status = solver.solve(m)
    if status == cp.UNKNOWN:
        raise TimeoutError("Search timed out. Try a smaller list.")
    if status not in (cp.OPTIMAL, cp.FEASIBLE):
        return
    value = lambda x: x if isinstance(x, int) else solver.value(x)  # noqa: E731
    items = [
        dict(
            item=k,
            qty=solver.value(q),
            vendor=v["id"],
            town=v["town"],
            pickup=h,
            local=v["kind"] != "Chain",
            kind=v["kind"],
            price=v["prices"][k],
            name=v["name"],
        )
        for q, k, v, h in b["rows"]
        if solver.value(q)
    ]
    return dict(
        optimal=status == cp.OPTIMAL,
        items=items,
        route=b["route"],
        hub=b["hub"],
        direct=b["direct"],
        total=value(b["total"]),
        service=b["service"],
        spend={k: value(s) for k, s in b["spend"].items()},
        local=sum(i["price"] * i["qty"] for i in items if i["local"]),
        goals=dict(
            cost=value(b["total"]),
            effort=value(b["effort"]),
            community=value(b["community"]),
        ),
    )


def options(t):
    """Pickup arrangements to evaluate: hub per town, plus farm handoff."""
    hubs = [None] if not t.lines else [t.end] if t.delivery else [1, 2, 3, 4]
    out = [(h, False) for h in hubs]
    if "farm" in t.stops and t.lines and not t.delivery:
        out += [(h, True) for h in [1, 2, 3, 4]]
    return out


_anchors, _lock = {}, Lock()


def anchors(t, vendors):
    """Best and worst value of each goal across single-goal optimal plans.

    The ranges do not depend on the priority weights, so the four presets
    shown together share one cached computation.
    """
    key = json.dumps(
        [t.model_dump(exclude={"weights", "split"}), vendors], sort_keys=True
    )
    with _lock:
        if key in _anchors:
            return _anchors[key]
        seen = []
        for hub, direct in options(t):
            for goal in ("cost", "effort", "community"):
                b = build(t, vendors, hub, direct)
                if not b:
                    break
                if goal == "cost":
                    objective = b["total"] * 1000 + b["effort"]
                elif goal == "effort":
                    objective = b["effort"] * 10**7 + b["total"]
                else:
                    objective = b["total"] - b["community"] * 10**4
                r = run(b, objective)
                if not r:
                    break
                seen.append(r["goals"])
        if not seen:
            result = None
        else:
            result = {
                g: (
                    min(s[g] for s in seen) if g != "community" else max(s[g] for s in seen),
                    max(s[g] for s in seen) if g != "community" else min(s[g] for s in seen),
                )
                for g in ("cost", "effort", "community")
            }
        if len(_anchors) > 256:
            _anchors.clear()
        _anchors[key] = result
        return result


def candidate(t, vendors, hub, direct, ranges):
    b = build(t, vendors, hub, direct)
    if not b or not ranges:
        return
    # Small floors keep zero-weight goals as tie-breakers, with price first:
    # between otherwise equal plans the cheaper one wins.
    w = [x + f for x, f in zip(t.weights, (2, 0.5, 0.5))]
    span = {g: abs(hi - lo) or 1 for g, (lo, hi) in ranges.items()}
    a = round(w[0] * SCALE / span["cost"])
    e = round(w[1] * SCALE / span["effort"])
    c = round(w[2] * SCALE / span["community"])
    r = run(b, a * b["total"] + e * b["effort"] - c * b["community"])
    if not r:
        return
    g = r["goals"]
    best = {k: v[0] for k, v in ranges.items()}
    r["score"] = (
        w[0] * (g["cost"] - best["cost"]) / span["cost"]
        + w[1] * (g["effort"] - best["effort"]) / span["effort"]
        + w[2] * (best["community"] - g["community"]) / span["community"]
    )
    return r


def solve(t, vendors, direct=False):
    ranges = anchors(t, vendors)
    found = [
        p
        for h, d in options(t)
        if d == direct and (p := candidate(t, vendors, h, d, ranges))
    ]
    if not found:
        return
    result = min(
        found, key=lambda p: (p["score"], p["route"]["minutes"], p["route"]["meters"])
    )
    result["optimal"] = all(o["optimal"] for o in found)
    return result


def plan(t, vendors):
    best = solve(t, vendors)
    split = solve(t, vendors, direct=True) if any(d for _, d in options(t)) else None
    if not best and not (split and t.split):
        relaxed = t.model_copy(update=dict(budget=0, caps={}, weights=[100, 0, 0]))
        minimum = solve(relaxed, vendors)
        issues = []
        for x in t.lines:
            available = sum(
                min(v["capacity"], v["stock"].get(x.item, 0))
                for v in vendors
                if (not x.vendor or v["id"] == x.vendor)
                and (not t.localOnly or v["kind"] != "Chain")
            )
            if available < x.qty:
                issues.append(x.item)
        replacements = []
        for x in t.lines:
            alt = {"dates": "rutab", "rutab": "dates"}.get(x.item)
            if not alt or any(y.item == alt for y in t.lines):
                continue
            lines = [
                y
                if y.item != x.item
                else y.model_copy(update=dict(item=alt, receipt=None, vendor=""))
                for y in t.lines
            ]
            trial = solve(t.model_copy(update=dict(lines=lines)), vendors)
            if trial:
                replacements.append(
                    dict(
                        old=x.item,
                        new=alt,
                        lines=lines,
                        total=trial["total"],
                        local=trial["local"],
                        minutes=trial["route"]["minutes"],
                    )
                )
        return dict(
            pickupOption=split,
            error="Check spending limits"
            if minimum
            else "Check stock, supplier choices, accessibility or trip duration",
            alternative=minimum,
            short=issues,
            replacements=replacements,
        )
    result = dict(split if split and t.split else best)
    result["singleTotal"] = best and best["total"]
    result["splitTotal"] = split and split["total"]
    result["other"] = best if split and t.split else split
    if not t.delivery:
        result["schedule"] = schedule(
            t, result["route"], result["hub"], result["direct"]
        )
    result["baseline"] = itinerary(t, extra=[7] if t.lines and not t.delivery else [])
    return result
