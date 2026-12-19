"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, Clock, Layers, Plus, RotateCcw, Store, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { ExploreMap, layout, type MapPoint } from "@/components/discover/explore-map";
import { RatingSummary } from "@/components/listing/reviews";
import { PairsWell } from "@/components/pairs-well";
import { PlaceImage } from "@/components/place-image";
import { SwipeCard } from "@/components/swipe-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { aed, duration } from "@/lib/format";
import type { Business, Place, Recommendation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

const REGIONS = ["Oasis", "Sands", "Coast", "Heartland"] as const;
const REGION_LABEL: Record<string, string> = { Oasis: "Liwa Oasis", Sands: "Dunes", Coast: "Coast", Heartland: "Madinat Zayed" };

export default function DiscoverPage() {
  return (
    <Suspense>
      <Discover />
    </Suspense>
  );
}

function Discover() {
  const params = useSearchParams();
  const router = useRouter();
  const anchor = params.get("from");
  const region = params.get("region");
  const { state, community, town, business } = useData();
  const { trip, ready, addStop, removeStop, update, hasStop } = useTrip();

  const [recs, setRecs] = useState<Recommendation[] | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [leaving, setLeaving] = useState<"add" | "skip" | null>(null);
  // ?place=farm opens the map with that place selected (links from the Explore slideshow)
  const [selected, setSelected] = useState<string | undefined>(() => {
    const id = params.get("place");
    return id ? `place:${id}` : undefined;
  });
  const [last, setLast] = useState<{ rec: Recommendation; dir: "add" | "skip" } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  // ---- data -------------------------------------------------------------
  const pickupKey = trip.lines.filter((l) => l.vendor).map((l) => `business:${l.vendor}`).join(",");
  const stopsKey = trip.stops.join(",");
  const skippedKey = skipped.join(",");

  const load = useCallback(async () => {
    try {
      const rows = await api<Recommendation[]>("community/recommendations", {
        stops: stopsKey ? stopsKey.split(",") : [],
        anchor: anchor ?? undefined,
        omit: [...(skippedKey ? skippedKey.split(",") : []), ...(pickupKey ? pickupKey.split(",") : [])].slice(-80),
        accessible: trip.accessible,
        town: trip.end,
      });
      setRecs(rows);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [stopsKey, anchor, skippedKey, pickupKey, trip.accessible, trip.end]);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  const townRegion = useMemo(() => {
    const m = new Map<number, string>();
    Object.values(state?.places ?? {}).forEach((p) => !m.has(p.town) && m.set(p.town, p.region));
    return m;
  }, [state]);

  const entities = useMemo(() => {
    if (!state || !community) return [];
    const places = Object.values(state.places).map((p) => ({ key: `place:${p.id}`, type: "place" as const, name: p.name, town: p.town }));
    const shops = community.businesses.map((b) => ({
      key: `business:${b.id}`,
      type: "business" as const,
      name: b.name,
      town: b.town,
      lat: b.lat,
      lng: b.lng,
    }));
    return [...places, ...shops];
  }, [state, community]);

  const positions = useMemo(() => (state ? layout(entities, state.coords) : {}), [entities, state]);

  const points: MapPoint[] = useMemo(
    () =>
      entities
        .filter((e) => !region || townRegion.get(e.town) === region || hasStop(e.key.split(":")[1]!))
        .filter((e) => positions[e.key])
        .map((e) => {
          const id = e.key.split(":")[1]!;
          const order = e.type === "place" ? trip.stops.indexOf(id) + 1 || undefined : undefined;
          return {
            key: e.key,
            type: e.type,
            name: e.name,
            lng: positions[e.key]![0],
            lat: positions[e.key]![1],
            order,
            pickup: e.type === "business" && trip.lines.some((l) => l.vendor === id),
          };
        }),
    [entities, positions, region, townRegion, trip.stops, trip.lines, hasStop],
  );

  const current = recs?.[0];
  const focusKey = selected ?? current?.target;
  const focus = focusKey ? positions[focusKey] : undefined;
  const regionKeys = useMemo(() => (region ? points.map((p) => p.key) : undefined), [region, points]);

  const routeTowns = useMemo(() => {
    if (!state || !trip.stops.length) return [];
    const towns = [trip.origin, ...trip.stops.map((s) => state.places[s]?.town ?? trip.end)];
    return towns.filter((t, i) => i === 0 || t !== towns[i - 1]);
  }, [state, trip.stops, trip.origin, trip.end]);

  // ---- actions ----------------------------------------------------------
  function addPickup(b: Business) {
    if (!b.item) return;
    update((t) => {
      const existing = t.lines.find((l) => l.item === b.item);
      return {
        lines: existing
          ? t.lines.map((l) => (l.item === b.item ? { ...l, vendor: b.id, receipt: null } : l))
          : [...t.lines, { item: b.item!, qty: 1, vendor: b.id }],
      };
    });
    toast.success(`Pickup from ${b.name} added`, { description: "Adjust the quantity in My trip." });
  }

  function apply(rec: Recommendation, dir: "add" | "skip") {
    if (dir === "skip") return setSkipped((s) => [...s, rec.target]);
    if (rec.type === "place") {
      addStop(rec.id);
      toast.success(`${rec.name} added to your trip`);
    } else addPickup(rec as Business & Recommendation);
  }

  function decide(dir: "add" | "skip") {
    if (!current || busy.current) return;
    busy.current = true;
    setLeaving(dir);
    setLast({ rec: current, dir });
    window.setTimeout(() => {
      apply(current, dir);
      setRecs((r) => (r ? r.slice(1) : r));
      setLeaving(null);
      busy.current = false;
    }, 260);
  }

  function undo() {
    if (!last) return;
    if (last.dir === "skip") setSkipped((s) => s.filter((t) => t !== last.rec.target));
    else if (last.rec.type === "place") removeStop(last.rec.id);
    else update((t) => ({ lines: t.lines.filter((l) => l.vendor !== last.rec.id) }));
    setLast(null);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (selected || (e.target as HTMLElement).closest("input,textarea,[contenteditable],[role=dialog]")) return;
      if (e.key === "ArrowRight") decide("add");
      if (e.key === "ArrowLeft") decide("skip");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onSelect = useCallback((key: string) => setSelected(key), []);
  const setRegion = (r: string | null) => router.replace(r ? `/discover?region=${r}` : "/discover", { scroll: false });

  // ---- selected entity --------------------------------------------------
  const [selType, selId] = (selected ?? "").split(":");
  const selPlace: Place | undefined = selType === "place" ? state?.places[selId!] : undefined;
  const selBiz: Business | undefined = selType === "business" ? business(selId!) : undefined;
  const anchorBiz = anchor ? business(anchor) : undefined;

  return (
    <div className="relative h-[calc(100dvh-72px-4.5rem-env(safe-area-inset-bottom))] overflow-hidden md:h-[calc(100dvh-72px)]">
      <div className="absolute inset-0">
        <ExploreMap points={points} selected={focusKey} onSelect={onSelect} routeTowns={routeTowns} focus={focus} fitKeys={regionKeys} />
      </div>

      {/* Region filter + legend */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-end gap-2 lg:left-[436px]">
        <div className="pointer-events-auto flex gap-1 overflow-x-auto rounded-full border bg-background/95 p-1 shadow-lg backdrop-blur">
          <button
            onClick={() => setRegion(null)}
            className={cn("rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap", !region ? "bg-ink text-paper" : "text-muted-foreground hover:bg-secondary")}
          >
            All regions
          </button>
          {REGIONS.map((r) => (
            <button
              key={r}
              onClick={() => setRegion(r)}
              className={cn("rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap", region === r ? "bg-ink text-paper" : "text-muted-foreground hover:bg-secondary")}
            >
              {REGION_LABEL[r]}
            </button>
          ))}
        </div>
        <div className="pointer-events-auto hidden items-center gap-3 rounded-full border bg-background/95 px-4 py-2 text-xs text-muted-foreground shadow-lg backdrop-blur xl:flex">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-full border-[3px] border-ink bg-card" /> Place
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-full border-2 border-copper bg-card" /> Local business
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-garnet" /> In your trip
          </span>
        </div>
      </div>

      {/* Side panel */}
      <aside
        className="absolute inset-x-0 bottom-0 max-h-[62%] overflow-y-auto rounded-t-3xl border-t bg-background/97 shadow-2xl backdrop-blur-md lg:top-3 lg:bottom-3 lg:left-3 lg:max-h-none lg:w-[410px] lg:rounded-3xl lg:border"
        aria-label="Discover panel"
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border lg:hidden" />
        <div className="space-y-4 p-4 sm:p-5">
          {selected && (selPlace || selBiz) ? (
            <SelectedCard
              place={selPlace}
              biz={selBiz}
              townName={town((selPlace ?? selBiz)!.town)}
              product={selBiz?.item ? state?.products[selBiz.item]?.name : undefined}
              inTrip={selPlace ? hasStop(selPlace.id) : trip.lines.some((l) => l.vendor === selBiz?.id)}
              onAdd={() => {
                if (selPlace) {
                  if (hasStop(selPlace.id)) removeStop(selPlace.id);
                  else {
                    addStop(selPlace.id);
                    toast.success(`${selPlace.name} added to your trip`);
                  }
                } else if (selBiz) addPickup(selBiz);
              }}
              onClose={() => setSelected(undefined)}
            />
          ) : null}
          {selected && (selPlace || selBiz) && (selPlace ? hasStop(selPlace.id) : trip.lines.some((l) => l.vendor === selBiz?.id)) && (
            <PairsWell key={selected} target={selected} kind={(selPlace ?? selBiz)!.kind} name={(selPlace ?? selBiz)!.name} variant="compact" onPick={onSelect} />
          )}
          {selected && (selPlace || selBiz) ? null : (
            <>
              <header>
                <p className="text-xs font-medium tracking-[0.2em] text-copper uppercase">{anchorBiz ? "Near a business" : "Suggested for you"}</p>
                <h1 className="mt-1 text-3xl">{anchorBiz ? anchorBiz.name : "Discover"}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {trip.stops.length
                    ? `Ranked by driving time from ${state?.places[trip.stops.at(-1)!]?.name ?? "your last stop"}.`
                    : "Swipe right to add, left to skip — or tap any pin on the map."}
                </p>
              </header>

              {error && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  {error}{" "}
                  <button className="underline" onClick={load}>
                    Try again
                  </button>
                </p>
              )}

              <div aria-live="polite">
                {recs === null ? (
                  <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
                ) : current ? (
                  <SwipeCard
                    key={current.target}
                    rec={current}
                    townName={town(current.town)}
                    productName={current.type === "business" && (current as Business).item ? state?.products[(current as Business).item!]?.name : undefined}
                    onDecide={decide}
                    leaving={leaving}
                  />
                ) : (
                  <div className="rounded-2xl border border-dashed p-6 text-center">
                    <p className="font-medium">You&apos;ve seen every suggestion</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => setSkipped([])}>
                      <RotateCcw /> Show skipped again
                    </Button>
                  </div>
                )}
              </div>

              {current && (
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" size="lg" onClick={() => decide("skip")} disabled={!!leaving} className="h-12 rounded-full">
                    <X /> Skip
                  </Button>
                  <Button size="lg" onClick={() => decide("add")} disabled={!!leaving} className="h-12 rounded-full">
                    <Check /> Add
                  </Button>
                </div>
              )}
              {last?.dir === "add" && (
                <PairsWell key={last.rec.target} target={last.rec.target} kind={last.rec.kind} name={last.rec.name} variant="compact" onPick={onSelect} />
              )}
              {last && (
                <button onClick={undo} className="mx-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                  <Undo2 className="size-3.5" /> Undo {last.dir}: {last.rec.name}
                </button>
              )}
              <label className="flex items-center justify-between gap-2 rounded-xl bg-secondary/60 px-3 py-2.5 text-sm">
                Step-free places only
                <Switch checked={trip.accessible} onCheckedChange={(v) => update({ accessible: Boolean(v) })} />
              </label>
            </>
          )}

          {/* Trip summary */}
          <section className="rounded-2xl bg-ink p-4 text-paper">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl">Your trip</h2>
              <span className="text-xs text-paper/60">
                {trip.stops.length} {trip.stops.length === 1 ? "stop" : "stops"} · {trip.lines.length} supplies
              </span>
            </div>
            {trip.stops.length > 0 ? (
              <ol className="mt-3 space-y-1.5">
                {trip.stops.map((id, i) => (
                  <li key={id} className="flex items-center gap-2.5 text-sm">
                    <span className="grid size-5 place-items-center rounded-full bg-paper text-[10px] font-semibold text-garnet">{i + 1}</span>
                    <button className="flex-1 truncate text-left hover:underline" onClick={() => setSelected(`place:${id}`)}>
                      {state?.places[id]?.name ?? id}
                    </button>
                    <button onClick={() => removeStop(id)} aria-label={`Remove ${state?.places[id]?.name}`} className="text-paper/50 hover:text-paper">
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-paper/60">Add a place and it will appear here and on the map.</p>
            )}
            <Link
              href="/trip"
              className={cn(buttonVariants({ size: "lg" }), "mt-4 w-full rounded-full bg-paper text-garnet hover:bg-paper/90", !trip.stops.length && "pointer-events-none opacity-50")}
            >
              Plan route & book <ArrowRight />
            </Link>
          </section>
        </div>
      </aside>
    </div>
  );
}

function SelectedCard({
  place,
  biz,
  townName,
  product,
  inTrip,
  onAdd,
  onClose,
}: {
  place?: Place;
  biz?: Business;
  townName: string;
  product?: string;
  inTrip: boolean;
  onAdd: () => void;
  onClose: () => void;
}) {
  const item = (place ?? biz)!;
  const href = place ? `/places/${place.id}` : `/businesses/${biz!.id}`;
  return (
    <article className="overflow-hidden rounded-2xl border bg-card">
      <div className="relative">
        <PlaceImage pic={item.pic} label={item.name} ar={place?.ar} className="aspect-[16/10] w-full" />
        <button onClick={onClose} aria-label="Back to suggestions" className="absolute top-3 left-3 grid size-9 place-items-center rounded-full bg-background/90 shadow">
          <X className="size-4" />
        </button>
      </div>
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant={biz ? "default" : "secondary"}>
            {biz && <Store className="size-3" />} {biz ? `Local business · ${biz.kind}` : place!.kind}
          </Badge>
          <span className="text-muted-foreground">{townName}</span>
        </div>
        <h2 className="text-2xl">{item.name}</h2>
        <RatingSummary target={place ? `place:${place.id}` : `business:${biz!.id}`} />
        <p className="text-sm leading-relaxed text-muted-foreground">{place?.description ?? biz?.description ?? biz?.offer}</p>
        {place && (
          <p className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Clock className="size-3.5" /> {duration(place.minutes)}
            </span>
            <span className="font-medium">{place.price ? `${aed(place.price)} pp` : "Free entry"}</span>
          </p>
        )}
        {biz && product && biz.price != null && (
          <p className="text-sm font-medium">
            {product} · {aed(biz.price)}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2 pt-1">
          {(place || product) && (
            <Button onClick={onAdd} variant={inTrip ? "secondary" : "default"} disabled={!!biz && inTrip}>
              {inTrip ? <Check /> : <Plus />} {inTrip ? (place ? "Remove" : "Added") : place ? "Add to trip" : "Add pickup"}
            </Button>
          )}
          <Link href={href} className={buttonVariants({ variant: "outline" })}>
            <Layers /> Details
          </Link>
        </div>
      </div>
    </article>
  );
}
