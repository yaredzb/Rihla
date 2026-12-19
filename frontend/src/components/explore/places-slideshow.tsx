"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Accessibility, ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Map, Plus } from "lucide-react";
import { toast } from "sonner";
import { Stars, useReviews } from "@/components/listing/reviews";
import { PlaceImage } from "@/components/place-image";
import { Skeleton } from "@/components/ui/skeleton";
import { duration } from "@/lib/format";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

const REGIONS = [
  { id: "Oasis", name: "Liwa Oasis", ar: "واحة ليوا" },
  { id: "Sands", name: "Empty Quarter", ar: "الربع الخالي" },
  { id: "Coast", name: "Coast & islands", ar: "الساحل" },
  { id: "Heartland", name: "Madinat Zayed", ar: "مدينة زايد" },
];
const KINDS = ["Heritage", "Desert", "Farms", "Coast", "Food"];
const SPEED = 40; // px per second

function Rating({ id }: { id: string }) {
  const { reviews, average } = useReviews(`place:${id}`);
  if (!reviews.length) return null;
  return (
    <span className="flex items-center gap-1 text-xs text-paper/80">
      <Stars value={average} /> {average.toFixed(1)}
    </span>
  );
}

function Slide({ place }: { place: Place }) {
  const { town } = useData();
  const { addStop, hasStop } = useTrip();
  const region = REGIONS.find((r) => r.id === place.region);
  const added = hasStop(place.id);
  return (
    <article className="group relative h-full overflow-hidden rounded-3xl bg-ink">
      <PlaceImage pic={place.pic} label={place.name} credit={false} className="absolute inset-0 size-full transition-transform duration-[1.2s] group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
      <Link href={`/places/${place.id}`} className="absolute inset-0" aria-label={`${place.name} details`} />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
        <span className="rounded-full bg-paper/90 px-2.5 py-1 text-[11px] font-medium text-ink">{place.kind}</span>
        {place.accessible && (
          <span className="grid size-7 place-items-center rounded-full bg-paper/90 text-ink" title="Step-free access">
            <Accessibility className="size-3.5" />
            <span className="sr-only">Step-free access</span>
          </span>
        )}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 text-paper">
        <p lang="ar" className="text-lg text-opal">
          {place.ar}
        </p>
        <h3 className="font-serif text-2xl leading-tight">{place.name}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-paper/75">
          <span>{region?.name ?? town(place.town)}</span>
          <span aria-hidden>·</span>
          <span className="flex items-center gap-1">
            <Clock className="size-3.5" /> {duration(place.minutes)}
          </span>
          <Rating id={place.id} />
        </p>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-paper/70">{place.subtitle || place.description}</p>
        <div className="pointer-events-auto mt-4 flex gap-2">
          <button
            onClick={() => {
              if (added) return;
              addStop(place.id);
              toast.success(`${place.name} added to your trip`);
            }}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
              added ? "bg-opal text-ink" : "bg-paper text-garnet hover:bg-paper/90",
            )}
          >
            {added ? <Check className="size-4" /> : <Plus className="size-4" />} {added ? "In your trip" : "Add to trip"}
          </button>
          <Link
            href={`/discover?place=${place.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-paper ring-1 ring-paper/40 transition-colors hover:bg-paper/15"
          >
            <Map className="size-4" /> Show on map
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Every place in Al Dhafra as a filterable, auto-advancing slideshow. */
export function PlacesSlideshow() {
  const { state } = useData();
  const [region, setRegion] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const track = useRef<HTMLUListElement>(null);
  const pos = useRef(0); // float scroll position (scrollLeft rounds to whole pixels)
  const nudge = useRef(0); // distance still to travel from an arrow press

  const places = Object.values(state?.places ?? {}).filter((p) => (!region || p.region === region) && (!kind || p.kind === kind));
  const count = (r: string | null) => Object.values(state?.places ?? {}).filter((p) => !r || p.region === r).length;
  const filterKey = `${region}|${kind}|${places.length}`;

  // Continuous roll. The list is rendered twice, so when we pass the first copy we jump back by its width
  // and the loop is seamless. Off for visitors who ask for reduced motion.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    el.scrollLeft = 0;
    pos.current = 0;
    nudge.current = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const half = el.scrollWidth / 2;
      if (half > el.clientWidth) {
        // The visitor swiped or used the scrollbar: continue from where they left it.
        if (Math.abs(el.scrollLeft - Math.round(pos.current)) > 2) pos.current = el.scrollLeft;
        const boost = nudge.current * 0.12;
        nudge.current -= boost;
        pos.current += (SPEED * dt) / 1000 + boost;
        if (pos.current >= half) pos.current -= half;
        if (pos.current < 0) pos.current += half;
        el.scrollLeft = pos.current;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [filterKey]);

  function step(dir: 1 | -1) {
    const card = track.current?.querySelector("li");
    nudge.current += dir * (card ? card.getBoundingClientRect().width + 16 : 320);
  }

  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
      active ? "border-ink bg-ink text-paper" : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground",
    );

  return (
    <section aria-labelledby="places-title" className="mx-auto max-w-7xl px-4 pt-28 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.25em] text-copper uppercase">
            {state ? `${Object.keys(state.places).length} places · four landscapes` : "Four landscapes"}
          </p>
          <h2 id="places-title" className="mt-3 text-4xl">
            Start from a place
          </h2>
        </div>
        <Link href={region ? `/discover?region=${region}` : "/discover"} className="inline-flex items-center gap-1.5 font-medium text-garnet hover:underline underline-offset-4">
          <Map className="size-4" /> {region ? `See ${REGIONS.find((r) => r.id === region)?.name} on the map` : "See everything on the map"}{" "}
          <ArrowRight className="size-4" />
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0" role="radiogroup" aria-label="Region">
          <button role="radio" aria-checked={!region} onClick={() => setRegion(null)} className={chip(!region)}>
            All regions <span className="opacity-60">{count(null)}</span>
          </button>
          {REGIONS.map((r) => (
            <button key={r.id} role="radio" aria-checked={region === r.id} onClick={() => setRegion(region === r.id ? null : r.id)} className={chip(region === r.id)}>
              {r.name} <span className="opacity-60">{count(r.id)}</span>
            </button>
          ))}
        </div>
        <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0" role="radiogroup" aria-label="Type of place">
          <span className="mr-1 text-xs text-muted-foreground">Type</span>
          {KINDS.map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(kind === k ? null : k)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                kind === k ? "bg-garnet text-paper" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {/* Slides */}
      <div className="relative mt-6">
        {!state ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="aspect-[4/5] rounded-3xl" />
            ))}
          </div>
        ) : places.length === 0 ? (
          <div className="rounded-3xl border border-dashed p-12 text-center text-muted-foreground">
            No {kind?.toLowerCase()} places in this region yet.{" "}
            <button onClick={() => setKind(null)} className="font-medium text-garnet hover:underline">
              Show all types
            </button>
          </div>
        ) : (
          <ul
            ref={track}
            aria-label="Places"
            className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {[0, 1].map((copy) =>
              places.map((p, i) => (
                <li
                  key={`${copy}-${p.id}`}
                  aria-roledescription={copy ? undefined : "slide"}
                  aria-label={copy ? undefined : `${i + 1} of ${places.length}: ${p.name}`}
                  aria-hidden={copy ? true : undefined}
                  inert={copy ? true : undefined}
                  className="aspect-[4/5] w-[82%] shrink-0 sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/3.4)]"
                >
                  <Slide place={p} />
                </li>
              )),
            )}
          </ul>
        )}

        {places.length > 1 && (
          <div className="mt-5 flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">Swipe, or use the arrows to move faster.</p>
            <div className="flex gap-2">
              <button
                onClick={() => step(-1)}
                aria-label="Previous places"
                className="grid size-11 place-items-center rounded-full border bg-card transition-colors hover:bg-secondary disabled:opacity-40"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                onClick={() => step(1)}
                aria-label="Next places"
                className="grid size-11 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-ink/90"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
