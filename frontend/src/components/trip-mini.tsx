"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBasket, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

/** Compact, always-visible summary of the current trip draft. */
export function TripMini({ className, cta = true }: { className?: string; cta?: boolean }) {
  const { trip, removeStop } = useTrip();
  const { state, town } = useData();

  return (
    <section aria-labelledby="trip-mini" className={cn("rounded-xl border bg-card p-4", className)}>
      <div className="flex items-center justify-between">
        <h2 id="trip-mini" className="font-semibold">
          Your trip
        </h2>
        <span className="text-xs text-muted-foreground">
          {trip.people} {trip.people === 1 ? "traveller" : "travellers"} · {trip.days} {trip.days === 1 ? "day" : "days"}
        </span>
      </div>

      {trip.stops.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No stops yet. Add a suggestion and it will appear here.
        </p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {trip.stops.map((id, i) => {
            const p = state?.places[id];
            return (
              <li key={id} className="group flex items-center gap-2.5 rounded-lg py-1 text-sm">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{p?.name ?? id}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">{p ? town(p.town) : ""}</span>
                <button
                  type="button"
                  onClick={() => removeStop(id)}
                  aria-label={`Remove ${p?.name ?? id}`}
                  className="grid size-6 place-items-center rounded-md text-muted-foreground opacity-60 hover:bg-muted hover:text-foreground hover:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {trip.lines.length > 0 && (
        <p className="mt-3 flex items-center gap-2 border-t pt-3 text-sm text-muted-foreground">
          <ShoppingBasket className="size-4" />
          {trip.lines.length} supply {trip.lines.length === 1 ? "item" : "items"} to pick up
        </p>
      )}

      {cta && (
        <Link
          href="/trip"
          className={cn(buttonVariants({ variant: trip.stops.length ? "default" : "outline" }), "mt-4 w-full")}
        >
          {trip.stops.length ? "Review and plan route" : "Open My trip"} <ArrowRight />
        </Link>
      )}
    </section>
  );
}
