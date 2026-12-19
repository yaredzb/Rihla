"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PlaceImage } from "@/components/place-image";
import { api } from "@/lib/api";
import { complementsFor, type Complement } from "@/lib/complements";
import type { Business, Recommendation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTrip } from "@/providers/trip-provider";

/**
 * "Pairs well with" — suggestions that complete a chosen place or business,
 * e.g. lunch at a family kitchen after the date grove.
 */
export function PairsWell({
  target,
  kind,
  name,
  variant = "light",
  onPick,
}: {
  target: string; // "place:farm" | "business:palm"
  kind: string;
  name: string;
  variant?: "light" | "compact";
  onPick?: (key: string) => void;
}) {
  const { trip, addStop, hasStop, update } = useTrip();
  const [items, setItems] = useState<Complement[] | null>(null);
  const [type, id] = target.split(":");

  useEffect(() => {
    let live = true;
    api<Recommendation[]>("community/recommendations", {
      stops: type === "place" ? [...trip.stops.filter((s) => s !== id), id] : trip.stops,
      anchor: type === "business" ? id : undefined,
      omit: [target],
      accessible: trip.accessible,
    })
      .then((rows) => live && setItems(complementsFor(kind, rows.filter((r) => !(r.type === "place" && trip.stops.includes(r.id))))))
      .catch(() => live && setItems([]));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, kind]);

  if (!items?.length) return null;

  function add(c: Complement) {
    if (c.rec.type === "place") {
      addStop(c.rec.id);
    } else {
      const b = c.rec as Business & Recommendation;
      if (!b.item) return;
      update((t) => ({
        lines: t.lines.some((l) => l.item === b.item)
          ? t.lines.map((l) => (l.item === b.item ? { ...l, vendor: b.id } : l))
          : [...t.lines, { item: b.item!, qty: 1, vendor: b.id }],
      }));
    }
    toast.success(`${c.rec.name} added`, { description: c.why });
  }

  return (
    <section aria-label={`Pairs well with ${name}`} className={cn(variant === "light" ? "space-y-4" : "space-y-2.5")}>
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-copper" />
        <h2 className={cn(variant === "light" ? "text-2xl" : "font-serif text-lg")}>Pairs well with {name}</h2>
      </div>
      <ul className={cn("grid gap-2.5", variant === "light" && "sm:grid-cols-3")}>
        {items.map((c) => {
          const added = c.rec.type === "place" ? hasStop(c.rec.id) : trip.lines.some((l) => l.vendor === c.rec.id);
          const href = c.rec.type === "place" ? `/places/${c.rec.id}` : `/businesses/${c.rec.id}`;
          return (
            <li key={c.rec.target} className="flex gap-3 rounded-xl border bg-card p-2.5">
              <PlaceImage pic={c.rec.pic} label={c.rec.name} credit={false} className="size-16 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium tracking-wide text-copper uppercase">{c.why}</p>
                {onPick ? (
                  <button onClick={() => onPick(c.rec.target)} className="block truncate text-left text-sm font-medium hover:underline">
                    {c.rec.name}
                  </button>
                ) : (
                  <Link href={href} className="block truncate text-sm font-medium hover:underline">
                    {c.rec.name}
                  </Link>
                )}
                <p className="truncate text-xs text-muted-foreground">
                  {c.rec.type === "business" ? "Local business" : c.rec.kind} · {c.rec.minutesAway ? `${c.rec.minutesAway} min away` : "Same area"}
                </p>
              </div>
              <button
                onClick={() => add(c)}
                disabled={added}
                aria-label={added ? `${c.rec.name} is in your trip` : `Add ${c.rec.name}`}
                className={cn(
                  "grid size-8 shrink-0 self-center place-items-center rounded-full transition-colors",
                  added ? "bg-secondary text-garnet" : "bg-garnet text-paper hover:bg-garnet/85",
                )}
              >
                {added ? <Check className="size-4" /> : <Plus className="size-4" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
