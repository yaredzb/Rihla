"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, HandHeart, MapPin, Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import { Stars, useReviews } from "@/components/listing/reviews";
import { PlaceImage } from "@/components/place-image";
import { Skeleton } from "@/components/ui/skeleton";
import { aed } from "@/lib/format";
import type { Business } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

const GROUPS = [
  { id: "all", label: "All local", kinds: null },
  { id: "family", label: "Family-run", kinds: ["Family"] },
  { id: "farms", label: "Farms & groves", kinds: ["Farm"] },
  { id: "shops", label: "Shops & outfitters", kinds: ["Grocer", "Equipment"] },
] as const;

const LABEL: Record<string, string> = {
  Family: "Family-run",
  Farm: "Farm",
  Grocer: "Local shop",
  Equipment: "Outfitter",
  Crafts: "Makers",
  Experience: "Experience",
};

function Card({ b }: { b: Business }) {
  const { state, town } = useData();
  const { trip, update } = useTrip();
  const { reviews, average } = useReviews(`business:${b.id}`);
  const product = b.item ? state?.products[b.item] : undefined;
  const picked = trip.lines.some((l) => l.vendor === b.id);

  function pickup() {
    if (!b.item || picked) return;
    update((t) => ({
      lines: t.lines.some((l) => l.item === b.item)
        ? t.lines.map((l) => (l.item === b.item ? { ...l, vendor: b.id } : l))
        : [...t.lines, { item: b.item!, qty: 1, vendor: b.id }],
    }));
    toast.success(`Pickup from ${b.name} added`, { description: product ? `1 × ${product.name}. Change the amount in My trip.` : undefined });
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border bg-card transition-shadow hover:shadow-lg">
      <div className="relative">
        <PlaceImage pic={b.pic} label={b.name} credit={false} className="aspect-[4/3] w-full transition-transform duration-700 group-hover:scale-105" />
        <span
          className={cn(
            "absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-medium",
            b.kind === "Family" ? "bg-garnet text-paper" : "bg-paper/90 text-ink",
          )}
        >
          {b.kind === "Family" && <HandHeart className="mr-1 inline size-3 -translate-y-px" />}
          {LABEL[b.kind] ?? b.kind}
        </span>
        {b.offer && (
          <span className="absolute right-3 bottom-3 left-3 flex items-start gap-1.5 rounded-xl bg-paper/95 px-3 py-2 text-xs text-ink shadow-sm">
            <Tag className="mt-0.5 size-3.5 shrink-0 text-copper" /> {b.offer}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-xl leading-snug">
          <Link href={`/businesses/${b.id}`} className="after:absolute after:inset-0 hover:text-garnet">
            {b.name}
          </Link>
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5" /> {town(b.town)}
          </span>
          {reviews.length > 0 && (
            <span className="flex items-center gap-1">
              <Stars value={average} /> {average.toFixed(1)}
            </span>
          )}
        </p>
        {product && (
          <p className="mt-3 text-sm">
            {product.name}
            {b.price != null && <span className="text-muted-foreground"> · {aed(b.price)} / {product.unit}</span>}
          </p>
        )}
        <div className="relative z-10 mt-auto flex items-center gap-2 pt-4">
          {product && (
            <button
              onClick={pickup}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
                picked ? "bg-secondary text-ink" : "bg-garnet text-paper hover:bg-garnet/90",
              )}
            >
              {picked ? <Check className="size-4" /> : <Plus className="size-4" />} {picked ? "Pickup added" : "Add pickup"}
            </button>
          )}
          <Link href={`/discover?from=${b.id}`} className="ml-auto text-sm font-medium text-garnet hover:underline underline-offset-4">
            Nearby →
          </Link>
        </div>
      </div>
    </article>
  );
}

/** The heart of RIHLA: the families, farms and makers visitors buy from. */
export function FamilyBusinesses() {
  const { community } = useData();
  const [group, setGroup] = useState<(typeof GROUPS)[number]["id"]>("all");
  const all = community?.businesses ?? [];
  const kinds = GROUPS.find((g) => g.id === group)?.kinds;
  // Family-run first, then farms, then everyone else.
  const order = (b: Business) => (b.kind === "Family" ? 0 : b.kind === "Farm" ? 1 : 2);
  const list = all.filter((b) => !kinds || (kinds as readonly string[]).includes(b.kind)).sort((a, b) => order(a) - order(b));
  const familyCount = all.filter((b) => b.kind === "Family").length;

  return (
    <section id="local" aria-labelledby="local-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-28 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.25em] text-copper uppercase">Buy local · أهل الظفرة</p>
          <h2 id="local-title" className="mt-3 max-w-2xl text-4xl sm:text-5xl">
            Meet the families behind your trip
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Every meal, date and jar of honey you pick up on RIHLA comes from a local business — most of them run by families who live
            along your route. Add a pickup and it&apos;s ready when you pass by.
          </p>
        </div>
        <dl className="flex gap-8">
          <div>
            <dt className="text-sm text-muted-foreground">Local businesses</dt>
            <dd className="font-serif text-4xl text-garnet">{all.length || "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Family-run</dt>
            <dd className="font-serif text-4xl text-garnet">{familyCount || "—"}</dd>
          </div>
        </dl>
      </div>

      <div className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="radiogroup" aria-label="Kind of business">
        {GROUPS.map((g) => {
          const n = all.filter((b) => !g.kinds || (g.kinds as readonly string[]).includes(b.kind)).length;
          return (
            <button
              key={g.id}
              role="radio"
              aria-checked={group === g.id}
              onClick={() => setGroup(g.id)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                group === g.id ? "border-ink bg-ink text-paper" : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {g.label} <span className="opacity-60">{n}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {!community
          ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-96 rounded-3xl" />)
          : list.slice(0, 8).map((b) => <Card key={b.id} b={b} />)}
      </div>

      <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-3xl bg-opal/40 p-6 sm:flex-row sm:items-center">
        <p className="text-sm">
          <b>Run a farm, kitchen or craft business?</b> Put yourself on the map and visitors passing nearby will find you.
        </p>
        <Link href="/business/register" className="inline-flex items-center gap-1.5 text-sm font-medium text-garnet hover:underline underline-offset-4">
          Register your business <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}
