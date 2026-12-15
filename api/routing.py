from itertools import permutations
from math import ceil

from .catalog import places, roads


def leg(a, b):
    seconds = roads["durations"][a][b]
    if seconds is None:
        return None
    return ceil(seconds / 60), round(roads["distances"][a][b])


def itinerary(t, hub=None, extra=(), direct=False):
    """Find shortest legal stop ordering from the directed road matrix."""
    visits = [places[k] for k in t.stops]
    if t.accessible and any(not v["accessible"] for v in visits):
        return
    start = t.end if t.delivery else t.origin
    nodes = {v["town"] for v in visits} | set(extra)
    if hub is not None:
        nodes.add(hub)
    best = None
    for mid in permutations(sorted(nodes - {start, t.end})):
        route = [start, *mid]
        if route[-1] != t.end:
            route.append(t.end)
        dist = clock = 0
        times = []
        for i, node in enumerate(route):
            if i:
                travel = leg(route[i - 1], node)
                if travel is None:
                    break
                clock += travel[0]
                dist += travel[1]
            dwell = sum(v["minutes"] for v in visits if v["town"] == node)
            pickup = node == hub or (direct and node == 6) or node in extra
            dwell += 15 * pickup
            # Local demo day starts at 08:00, visits end by 18:00.
            if dwell and clock % 1440 + dwell > 600:
                clock = (clock // 1440 + 1) * 1440
            times.append(clock)
            clock += dwell
        else:
            if clock > (t.days - 1) * 1440 + 720:
                continue
            if not best or (dist, clock) < (best["meters"], best["minutes"]):
                best = dict(nodes=route, meters=dist, minutes=clock, times=times)
    return best
