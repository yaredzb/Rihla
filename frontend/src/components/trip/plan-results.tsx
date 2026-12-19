"use client";

import { Car, Clock, HandCoins, MapPin, Package, Route as RouteIcon, Wallet } from "lucide-react";
import { RouteMap, type MapMarker } from "@/components/route-map";
import { Badge } from "@/components/ui/badge";
import { aed, clock, duration, km } from "@/lib/format";
import type { Plan } from "@/lib/types";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Clock; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </p>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function PlanResults({ plan }: { plan: Plan }) {
  const { state, town } = useData();
  const { trip } = useTrip();
  if (!state) return null;

  const { route } = plan;
  const goods = plan.items.reduce((s, x) => s + x.qty * x.price, 0);
  const localShare = goods ? Math.round((plan.local / goods) * 100) : 0;
  const visits = trip.stops.map((id) => state.places[id]!).filter(Boolean);

  // One timeline row per town on the route.
  const rows = route.nodes.map((node, i) => ({
    node,
    time: route.times[i] ?? 0,
    places: visits.filter((p) => p.town === node),
    pickups: plan.items.filter((x) => x.pickup === node),
    first: i === 0,
    last: i === route.nodes.length - 1,
  }));

  const markers: MapMarker[] = rows.map((r) => ({
    town: r.node,
    label: town(r.node),
    tone: r.pickups.length && !r.places.length ? "pickup" : "stop",
  }));

  const suppliers = Array.from(new Set(plan.items.map((x) => x.vendor)));
  const baseline = plan.baseline;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Wallet} label="Total cost" value={aed(plan.total)} hint={`${aed(Math.round(plan.total / trip.people))} per person`} />
        <Stat icon={Clock} label="Trip duration" value={duration(route.minutes)} hint="Driving, visits and pickups" />
        <Stat icon={Car} label="Distance" value={km(route.meters)} hint={`${route.nodes.length} towns`} />
        <Stat
          icon={HandCoins}
          label="Spent locally"
          value={aed(plan.local)}
          hint={goods ? `${localShare}% of supplies from independents` : "No supplies in this trip"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <section aria-labelledby="itinerary" className="rounded-xl border bg-card p-5">
          <h3 id="itinerary" className="flex items-center gap-2 font-semibold">
            <RouteIcon className="size-4 text-primary" /> Your day, in order
          </h3>
          <ol className="relative mt-5 space-y-0">
            {rows.map((r, i) => (
              <li key={`${r.node}-${i}`} className="relative flex gap-4 pb-6 last:pb-0">
                {!r.last && <span aria-hidden className="absolute top-8 left-[15px] h-[calc(100%-2rem)] w-px bg-border" />}
                <span className="z-10 grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground ring-4 ring-card">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 pt-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <p className="font-medium">{town(r.node)}</p>
                    <span className="text-sm tabular-nums text-muted-foreground">{clock(r.time)}</span>
                    {r.first && <Badge variant="outline">Start</Badge>}
                    {r.last && !r.first && <Badge variant="outline">End</Badge>}
                  </div>
                  {(r.places.length > 0 || r.pickups.length > 0) && (
                    <ul className="mt-2 space-y-1.5">
                      {r.places.map((p) => (
                        <li key={p.id} className="flex items-center gap-2 text-sm">
                          <MapPin className="size-3.5 text-primary" />
                          Visit <span className="font-medium">{p.name}</span>
                          <span className="text-muted-foreground">· {duration(p.minutes)}</span>
                        </li>
                      ))}
                      {Object.entries(
                        r.pickups.reduce<Record<string, typeof r.pickups>>((acc, x) => {
                          (acc[x.name] ??= []).push(x);
                          return acc;
                        }, {}),
                      ).map(([name, items]) => (
                        <li key={name} className="flex items-start gap-2 text-sm">
                          <Package className="mt-0.5 size-3.5 text-amber-600" />
                          <span>
                            Pick up from <span className="font-medium">{name}</span>
                            <span className="text-muted-foreground">
                              {" "}
                              · {items.map((x) => `${x.qty} × ${state.products[x.item]?.name}`).join(", ")}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="space-y-3">
          <RouteMap nodes={route.nodes} markers={markers} className="aspect-[605/520]" />
          <p className="text-xs text-muted-foreground">
            Numbers match the order above. Amber pins are supply pickups. Times are modelled estimates, not navigation.
          </p>
        </div>
      </div>

      {plan.items.length > 0 && (
        <section aria-labelledby="breakdown" className="rounded-xl border bg-card">
          <header className="flex items-center justify-between border-b px-5 py-4">
            <h3 id="breakdown" className="font-semibold">
              What you&apos;ll buy and from whom
            </h3>
            <span className="text-sm text-muted-foreground">
              {suppliers.length} {suppliers.length === 1 ? "supplier" : "suppliers"}
            </span>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="px-5 py-2.5 font-medium">Item</th>
                  <th className="px-3 py-2.5 font-medium">Supplier</th>
                  <th className="px-3 py-2.5 font-medium">Pickup</th>
                  <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {plan.items.map((x) => (
                  <tr key={`${x.item}-${x.vendor}`}>
                    <td className="px-5 py-3">
                      <span className="font-medium">{state.products[x.item]?.name}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        · {x.qty} × {aed(x.price)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {x.name}{" "}
                      {x.local ? (
                        <Badge variant="secondary" className="ml-1">
                          Local {x.kind.toLowerCase()}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="ml-1">
                          Chain
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{town(x.pickup)}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{aed(x.qty * x.price)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t text-sm">
                {Object.entries(plan.spend)
                  .filter(([k]) => k !== "Groceries" && k !== "Equipment" && k !== "Dining" && k !== "Crafts")
                  .map(([k, v]) => (
                    <tr key={k}>
                      <td colSpan={3} className="px-5 py-2 text-muted-foreground">
                        {k === "Experiences" ? "Visit fees (all travellers)" : k === "Fulfilment" ? "Pickup and service fees" : k}
                      </td>
                      <td className="px-5 py-2 text-right tabular-nums">{aed(v)}</td>
                    </tr>
                  ))}
                <tr className="border-t font-semibold">
                  <td colSpan={3} className="px-5 py-3">
                    Total
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">{aed(plan.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      {(plan.other || baseline) && (
        <section aria-labelledby="compare" className="rounded-xl border bg-card p-5">
          <h3 id="compare" className="font-semibold">
            How this compares
          </h3>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-primary/40 bg-primary/[0.03] p-4">
              <p className="text-xs font-medium text-primary">This plan</p>
              <p className="mt-1 text-lg font-semibold">{aed(plan.total)}</p>
              <p className="text-sm text-muted-foreground">
                {duration(route.minutes)} · {km(route.meters)}
              </p>
            </div>
            {plan.other && (
              <div className="rounded-lg border p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  {plan.other.direct ? "Also collect at the farm" : "Single pickup hub"}
                </p>
                <p className="mt-1 text-lg font-semibold">{aed(plan.other.total)}</p>
                <p className="text-sm text-muted-foreground">
                  {duration(plan.other.route.minutes)} · {aed(plan.other.local)} local
                </p>
              </div>
            )}
            {baseline && (
              <div className="rounded-lg border p-4">
                <p className="text-xs font-medium text-muted-foreground">Typical trip via city supermarket</p>
                <p className="mt-1 text-lg font-semibold">{duration(baseline.minutes)}</p>
                <p className="text-sm text-muted-foreground">
                  {km(baseline.meters)} ·{" "}
                  {baseline.minutes > route.minutes
                    ? `${duration(baseline.minutes - route.minutes)} longer than this plan`
                    : `${duration(route.minutes - baseline.minutes)} shorter, but less local spend`}
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
