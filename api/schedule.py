"""Spread a planned route over the days of the trip.

The solver decides the order of towns and the pickup. This module decides which
day and what time each visit falls on: farms in the morning, dunes towards
sunset. Longer gaps are returned as free time with nearby places that would fit,
so no part of a day is left unexplained. Times are minutes after 08:00.
"""

from itertools import combinations

from .catalog import places
from .routing import leg

DAY = 600  # 18:00, when daytime visits end
LATEST = 720  # 20:00, evening visits and evening drives end
PICKUP = 15
GAP = 90  # shorter waits are ordinary slack and stay unlisted
NEAR = 60  # longest one-way drive for a suggestion

# Preferred start and latest finish, following the "best time" in the catalogue.
PREFERRED = dict(
    harbour=(60, DAY),
    farm=(75, DAY),
    island=(60, DAY),
    fort=(120, DAY),
    forts=(120, DAY),
    festival=(420, LATEST),
    sea=(480, DAY),
    coast=(495, DAY),
    dunes=(480, LATEST),
    night=(555, LATEST),
    table=(570, LATEST),
)
# Fine at any hour, so nobody waits around for them on the last day.
ANYTIME = {"table", "festival"}


def activities(t, hub, direct, nodes):
    """Pickups and visits in route order, each town's visits by time of day."""
    out = []
    for i, node in enumerate(nodes):
        # A town is only visited once, even if the route starts and ends there.
        if node in nodes[:i]:
            continue
        if node == hub:
            out.append(dict(kind="pickup", town=node, minutes=PICKUP))
        visits = [places[k] for k in t.stops if places[k]["town"] == node]
        for v in sorted(visits, key=lambda v: PREFERRED[v["id"]][0]):
            out.append(dict(kind="visit", town=node, minutes=v["minutes"], place=v["id"]))
        if direct and node == 6:
            out.append(dict(kind="pickup", town=node, minutes=PICKUP))
    return out


def window(a, final=False):
    if a["kind"] != "visit":
        return 0, DAY
    begin, end = PREFERRED[a["place"]]
    return (min(begin, 120) if final and a["place"] in ANYTIME else begin), end


def simulate(groups, nodes, morning):
    """Clock one way of splitting the activities over days."""
    position = 0
    penalty, late, idle = 0, 0, 0
    days, loads = [], []

    def drive(to):
        """Follow the route to a later town and return the minutes."""
        nonlocal position
        total = 0
        while nodes[position] != to:
            total += leg(nodes[position], nodes[position + 1])[0]
            position += 1
        return total

    for n, group in enumerate(groups):
        final = n == len(groups) - 1
        clock = morning
        stops = []
        if n == 0:
            stops.append(dict(kind="start", town=nodes[0], at=clock, minutes=0, drive=0))
        travel = [drive(a["town"]) for a in group]
        # The last day has to reach the destination in time.
        mark = position
        home = drive(nodes[-1]) if final else 0
        position = mark
        # Latest start that still leaves room for the rest of the day.
        limits, end = [], LATEST - home
        for a, d in reversed(list(zip(group, travel))):
            start = min(end, window(a)[1]) - a["minutes"]
            limits.insert(0, start)
            end = start - d
        for a, d, limit in zip(group, travel, limits):
            arrive = clock + d
            best = window(a, final)[0]
            start = max(arrive, min(best, limit))
            penalty += max(0, start - limit)
            # Waiting half a day for one visit is worse than a fuller day.
            idle += start - arrive if start - arrive >= GAP else 0
            if start - arrive >= GAP and d:
                # Drive first, then spend the spare time where the visit is.
                stops.append(
                    dict(kind="arrive", town=a["town"], at=arrive, minutes=0, drive=d)
                )
                d = 0
            stops.append(dict(a, at=start, drive=d))
            # How far from its best time a visit lands, for choosing days.
            late += abs(start - best) if a["kind"] == "visit" else 0
            clock = start + a["minutes"]
        # Evening drive towards tomorrow's first stop, or to the destination.
        ahead = next((g[0]["town"] for g in groups[n + 1 :] if g), nodes[-1])
        mark = position
        if final:
            on = home
            drive(nodes[-1])
        else:
            on = drive(ahead)
            if clock + on > LATEST:
                on, position = 0, mark
        if on:
            clock += on
            stops.append(
                dict(kind="arrive", town=nodes[position], at=clock, minutes=0, drive=on)
            )
        days.append(dict(town=nodes[position], stops=stops))
        loads.append(sum(x["drive"] + x["minutes"] for x in stops))
    return penalty, max(loads) + late + idle, days


def ideas(t, town, start, end, used):
    """Places near a free slot that fit it and are not in the trip yet."""
    out = []
    for k, v in places.items():
        if k in used or k in t.stops or (t.accessible and not v["accessible"]):
            continue
        there, back = leg(town, v["town"]), leg(v["town"], town)
        if not there or not back or there[0] > NEAR:
            continue
        begin = max(start + there[0], PREFERRED[k][0])
        done = begin + v["minutes"]
        if done > PREFERRED[k][1] or done + back[0] > max(end, LATEST):
            continue
        out.append((there[0], k))
    chosen = [dict(place=k, drive=m) for m, k in sorted(out)[:1]]
    used.update(x["place"] for x in chosen)
    return chosen


def suggest(t, days):
    """One idea per free slot first, then a second where places remain."""
    used = set()
    slots = [x for d in days for x in d["stops"] if x["kind"] == "free"]
    for x in [*slots, *slots]:
        x["ideas"] += ideas(t, x["town"], x["at"], x["at"] + x["minutes"], used)


def fill(t, days, morning):
    """Name the open hours between stops and after the last one."""
    for d in days:
        out, clock, town = [], morning, d["town"]
        if d["stops"]:
            town = d["stops"][0]["town"]
        for s in [*d["stops"], None]:
            until = s["at"] - s["drive"] if s else DAY
            if until - clock >= GAP:
                out.append(
                    dict(
                        kind="free",
                        town=town,
                        at=clock,
                        minutes=until - clock,
                        drive=0,
                        ideas=[],
                    )
                )
            if s:
                out.append(s)
                clock, town = s["at"] + s["minutes"], s["town"]
        d["stops"] = out
    suggest(t, days)
    return days


def schedule(t, route, hub, direct):
    nodes = route["nodes"]
    acts = activities(t, hub, direct, nodes)
    visits = [i for i, a in enumerate(acts) if a["kind"] == "visit"]
    # With days to spare the first one is for the drive and the pickup.
    starts = visits if t.days > len(visits) else visits[1:]
    count = min(t.days, len(starts) + 1)
    best = None
    # Start at 09:00 when the trip allows it, otherwise at 08:00.
    for morning in (60, 0):
        for used in range(1, count + 1):
            for cuts in combinations(starts, used - 1):
                edges = [0, *cuts, len(acts)]
                groups = [acts[a:b] for a, b in zip(edges, edges[1:])]
                penalty, strain, days = simulate(groups, nodes, morning)
                # Plans that fit come first, then plans that use every day,
                # then little waiting, good times of day and no crowded day.
                key = (penalty, -used, strain)
                if best is None or key < best[0]:
                    best = key, days, morning
        if best[0][0] == 0:
            break
    _, days, morning = best
    while len(days) < t.days:
        days.append(dict(town=days[-1]["town"], stops=[]))
    return dict(
        days=fill(t, days, morning),
        driving=sum(leg(a, b)[0] for a, b in zip(nodes, nodes[1:])),
    )
