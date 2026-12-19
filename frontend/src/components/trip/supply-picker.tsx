"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Lightbulb, Map, Plus, Search, Store } from "lucide-react";
import { toast } from "sonner";
import { PlaceImage } from "@/components/place-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { aed } from "@/lib/format";
import type { AppState, Trip } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

type Idea = { item: string; qty: number; why: string; for: string };

/** What each kind of place calls for, sized to the group. */
function ideasFor(state: AppState, trip: Trip): Idea[] {
  const month = Number(state.today.slice(5, 7));
  const people = Math.max(1, trip.people);
  const days = Math.max(1, trip.days);
  const out: Idea[] = [];
  const push = (item: string, qty: number, why: string, place: string) => {
    if (!state.products[item]) return;
    const had = out.find((o) => o.item === item);
    if (had) return void (had.qty = Math.max(had.qty, qty));
    out.push({ item, qty: Math.max(1, qty), why, for: place });
  };

  const stops = trip.stops.map((s) => state.places[s]).filter(Boolean);
  for (const p of stops) {
    switch (p!.kind) {
      case "Desert":
        push("water", Math.ceil((people * days * 2) / 6), "No shops in the dunes. About 2 L per person a day.", p!.name);
        if (days > 1 || p!.id === "night") push("tent", Math.ceil(people / 5), "For a night under the stars.", p!.name);
        push("coffee", 1, "Gahwa by the fire is part of the experience.", p!.name);
        break;
      case "Farms":
        if (month >= 6 && month <= 8) push("rutab", Math.ceil(people / 4), "Rutab season — buy them fresh at the grove.", p!.name);
        else push("dates", Math.ceil(people / 5), "Khalas dates straight from Liwa farms.", p!.name);
        push("honey", 1, "Local Sidr honey is sold near the groves.", p!.name);
        break;
      case "Heritage":
        push("water", Math.ceil(people / 6), "Shade is limited around the forts.", p!.name);
        push("sadu", 1, "A handwoven souvenir from local makers.", p!.name);
        break;
      case "Coast":
        push("water", Math.ceil(people / 6), "For the drive along the coast.", p!.name);
        push("bread", Math.ceil(people / 6), "Fresh khubz for a beach picnic.", p!.name);
        break;
      case "Food":
        push("coffee", 1, "Take some Arabic coffee home.", p!.name);
        break;
    }
  }
  const hasFood = stops.some((p) => p!.kind === "Food");
  if (stops.length >= 2 && !hasFood) push("meal", people, "Your route has no meal stop — order lunch for pickup.", "your day");
  return out;
}

/** Match free text ("dates", "تمر", "something to sleep in") to products. */
function search(state: AppState, q: string) {
  const words = q
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((w) => w.length > 1);
  if (!words.length) return [];
  return Object.entries(state.products)
    .map(([k, p]) => {
      const hay = `${p.name} ${p.aliases} ${p.ar} ${p.category}`.toLowerCase();
      const score = words.reduce((s, w) => s + (hay.includes(w) ? (p.name.toLowerCase().includes(w) ? 3 : 2) : hay.includes(w.slice(0, -1)) && w.length > 3 ? 1 : 0), 0);
      return { k, p, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function SupplyPicker() {
  const { state, town } = useData();
  const { trip, setQty } = useTrip();
  const [q, setQ] = useState("");
  const [browse, setBrowse] = useState(false);

  const ideas = useMemo(() => (state ? ideasFor(state, trip) : []), [state, trip]);
  const results = useMemo(() => (state ? search(state, q) : []), [state, q]);

  if (!state) return null;
  const inBasket = (k: string) => trip.lines.some((l) => l.item === k);
  const stopTowns = new Set(trip.stops.map((s) => state.places[s]?.town));

  /** Nearest supplier for an item: one in a town you're visiting first. */
  function supplier(item: string) {
    const sellers = state!.vendors.filter((v) => v.prices[item] != null && (v.stock[item] ?? 0) > 0);
    const near = sellers.find((v) => stopTowns.has(v.town));
    const v = near ?? sellers[0];
    return v ? { name: v.name, town: town(v.town), near: !!near, price: v.prices[item]! } : null;
  }

  function add(item: string, qty = 1) {
    setQty(item, qty);
    toast.success(`${state!.products[item]?.name} added`, { description: "RIHLA picks the best supplier when you plan." });
  }

  if (trip.stops.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-secondary/30 px-6 py-10 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-garnet/10 text-garnet">
          <Map className="size-5" />
        </span>
        <p className="font-serif text-xl">Choose your places first</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Once you know where you&apos;re going, RIHLA suggests what to bring and which local suppliers on your route sell it.
        </p>
        <Link href="/discover" className={cn(buttonVariants(), "mt-2 rounded-full")}>
          Find places on the map
        </Link>
      </div>
    );
  }

  const suggestions = ideas.filter((i) => !inBasket(i.item));

  return (
    <div className="space-y-6">
      {/* Free text */}
      <div>
        <label htmlFor="want" className="text-sm font-medium">
          What do you want to bring?
        </label>
        <form
          className="relative mt-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            const top = results[0];
            if (top && !inBasket(top.k)) {
              add(top.k);
              setQ("");
            }
          }}
        >
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="want"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="e.g. dates, honey, a tent, تمر"
            className="h-11 rounded-full pl-9"
            autoComplete="off"
          />
        </form>
        {q.trim().length > 1 && (
          <ul className="mt-2 divide-y rounded-2xl border bg-card">
            {results.length === 0 ? (
              <li className="p-4 text-sm text-muted-foreground">
                No supplier on RIHLA sells &ldquo;{q}&rdquo; yet. Try dates, water, coffee, honey, bread, a tent or a meal.
              </li>
            ) : (
              results.slice(0, 4).map(({ k, p }) => {
                const s = supplier(k);
                return (
                  <li key={k} className="flex items-center gap-3 p-3">
                    <PlaceImage pic={p.pic} label={p.name} credit={false} className="size-12 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {p.name} <span className="font-normal text-muted-foreground">· {p.unit}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {s ? `${s.near ? "On your route" : "Available"}: ${s.name}, ${s.town} · ${aed(s.price)}` : "Currently out of stock"}
                      </p>
                    </div>
                    <Button size="sm" variant={inBasket(k) ? "secondary" : "default"} disabled={inBasket(k) || !s} className="rounded-full" onClick={() => add(k)}>
                      {inBasket(k) ? <><Check /> Added</> : <><Plus /> Add</>}
                    </Button>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      {/* Suggestions from the chosen places */}
      {suggestions.length > 0 && (
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Lightbulb className="size-4 text-copper" /> Suggested for your places
          </p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {suggestions.map((i) => {
              const p = state.products[i.item]!;
              const s = supplier(i.item);
              return (
                <li key={i.item} className="flex gap-3 rounded-2xl border bg-card p-3">
                  <PlaceImage pic={p.pic} label={p.name} credit={false} className="size-14 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium tracking-wide text-copper uppercase">For {i.for}</p>
                    <p className="text-sm font-medium">
                      {i.qty} × {p.name}
                    </p>
                    <p className="text-xs leading-snug text-muted-foreground">{i.why}</p>
                    {s && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Store className="size-3" /> {s.name}, {s.town}
                      </p>
                    )}
                  </div>
                  <Button size="icon-sm" className="shrink-0 self-center rounded-full" disabled={!s} onClick={() => add(i.item, i.qty)} aria-label={`Add ${i.qty} ${p.name}`}>
                    <Plus />
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Everything else */}
      <div>
        <button onClick={() => setBrowse(!browse)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" aria-expanded={browse}>
          <ChevronDown className={cn("size-4 transition-transform", browse && "rotate-180")} /> Browse all supplies
        </button>
        {browse && (
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(state.products)
              .filter(([k]) => !inBasket(k))
              .map(([k, p]) => (
                <Button key={k} variant="outline" size="sm" onClick={() => add(k)} className="rounded-full font-normal">
                  <Plus /> {p.name}
                </Button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
