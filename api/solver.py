from collections import defaultdict

from ortools.sat.python import cp_model as cp

from .catalog import places, products
from .routing import itinerary, leg


def candidate(t, vendors, hub, direct):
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
    # Reference points use requested units, independent of the winning price.
    units = sum(x.qty for x in t.lines)
    factors = {x.item: (products[x.item]["ref"] or 41500) // 100 for x in t.lines}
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
            q = m.new_int_var(0, min(line.qty, v["stock"][k]), v["id"] + k)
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
    cost, ease, community = t.weights
    effort = route["minutes"] + sum(active) * 5 + direct * 12
    # All three terms are expressed relative to the same basket reference.
    m.minimize(
        (cost * 10 + 1) * total
        + ease * effort * max(20, base * 3)
        - community * participation * 120
    )
    solver = cp.CpSolver()
    solver.parameters.num_search_workers = 1
    solver.parameters.max_time_in_seconds = 1.0
    status = solver.solve(m)
    if status == cp.UNKNOWN:
        raise TimeoutError("Search timed out. Try a smaller list.")
    if status not in (cp.OPTIMAL, cp.FEASIBLE):
        return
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
        for q, k, v, h in rows
        if solver.value(q)
    ]
    return dict(
        score=solver.objective_value,
        optimal=status == cp.OPTIMAL,
        items=items,
        route=route,
        hub=hub,
        direct=direct,
        total=solver.value(total),
        service=service,
        spend={k: solver.value(s) for k, s in spend.items()},
        local=sum(i["price"] * i["qty"] for i in items if i["local"]),
    )


def solve(t, vendors):
    hubs = [None] if not t.lines else [t.end] if t.delivery else [1, 2, 3, 4]
    options = [p for h in hubs if (p := candidate(t, vendors, h, False))]
    if not options:
        return
    result = min(
        options, key=lambda p: (p["score"], p["route"]["minutes"], p["route"]["meters"])
    )
    result["optimal"] = all(o["optimal"] for o in options)
    return result


def plan(t, vendors):
    best = solve(t, vendors)
    split = None
    if "farm" in t.stops and t.lines and not t.delivery:
        opts = [p for h in [1, 2, 3, 4] if (p := candidate(t, vendors, h, True))]
        if opts:
            split = min(opts, key=lambda p: (p["score"], p["route"]["minutes"]))
            split["optimal"] = all(p["optimal"] for p in opts)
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
    result["baseline"] = itinerary(t, extra=[7] if t.lines and not t.delivery else [])
    return result
