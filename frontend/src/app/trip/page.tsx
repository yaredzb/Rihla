"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Loader2, RefreshCw, Route, Sparkles } from "lucide-react";
import { CheckoutDialog } from "@/components/trip/checkout-dialog";
import { PlanResults } from "@/components/trip/plan-results";
import { TripBuilder } from "@/components/trip/trip-builder";
import { LoadSampleButton } from "@/components/load-sample";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { aed } from "@/lib/format";
import type { Plan } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

type Failure = { error: string; alternative?: Plan | null; short?: string[] };

export default function TripPage() {
  const { state, account } = useData();
  const { trip, ready } = useTrip();
  const [view, setView] = useState<"build" | "plan">("build");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planFor, setPlanFor] = useState<string>("");
  const [failure, setFailure] = useState<Failure | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const key = JSON.stringify(trip);
  const stale = plan && planFor !== key;
  const empty = trip.stops.length === 0 && trip.lines.length === 0;

  async function calculate() {
    setLoading(true);
    setFailure(null);
    setView("plan");
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const p = await api<Plan & Failure>("plan", trip);
      if (p.error) {
        setFailure(p);
        setPlan(null);
      } else {
        setPlan(p);
        setPlanFor(key);
      }
    } catch (e) {
      setFailure({ error: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (view === "plan" && !plan && !loading && !failure && !empty && ready) calculate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, ready]);

  if (!ready || !state) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div ref={top} className="mx-auto max-w-6xl scroll-mt-20 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold sm:text-3xl">My trip</h1>
          <p className="mt-1.5 text-muted-foreground">
            {empty
              ? "Start by adding a place you want to visit."
              : view === "build"
                ? "Check the details, then let RIHLA plan the route and pickups."
                : "Your calculated route, purchases and how it compares."}
          </p>
        </div>
        {!empty && (
          <div role="tablist" aria-label="Trip steps" className="inline-flex rounded-lg bg-muted p-1 text-sm">
            {(
              [
                ["build", "1. Build"],
                ["plan", "2. Route & cost"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => (v === "plan" && (!plan || stale) ? calculate() : setView(v))}
                className={cn(
                  "rounded-md px-4 py-1.5 font-medium text-muted-foreground transition-colors",
                  view === v && "bg-card text-foreground shadow-sm",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      {empty ? (
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Browse places",
              body: "Pick a fort, farm, coast or dune camp from the list.",
              action: (
                <Link href="/#places" className={buttonVariants({ variant: "outline" })}>
                  Browse places
                </Link>
              ),
            },
            {
              title: "Ask RIHLA",
              body: "Describe your day and get a calculated proposal to apply.",
              action: (
                <Link href="/assistant" className={buttonVariants({ variant: "outline" })}>
                  <Sparkles /> Ask RIHLA
                </Link>
              ),
            },
            {
              title: "Start from a sample",
              body: "Load a three-day Liwa trip for five and edit it.",
              action: <LoadSampleButton variant="outline">Load sample</LoadSampleButton>,
            },
          ].map((c) => (
            <div key={c.title} className="flex flex-col rounded-xl border bg-card p-5">
              <h2 className="font-semibold">{c.title}</h2>
              <p className="mt-1 mb-4 text-sm text-muted-foreground">{c.body}</p>
              <div className="mt-auto">{c.action}</div>
            </div>
          ))}
        </div>
      ) : view === "build" ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <TripBuilder />
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border bg-card p-5">
              <h2 className="font-semibold">Ready to plan?</h2>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Places</dt>
                  <dd>{trip.stops.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Supplies</dt>
                  <dd>{trip.lines.reduce((s, l) => s + l.qty, 0)} units</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Budget</dt>
                  <dd>{trip.budget ? aed(trip.budget) : "No limit"}</dd>
                </div>
              </dl>
              <Button size="lg" className="mt-5 hidden w-full lg:flex" onClick={calculate}>
                <Route /> Plan my route
              </Button>
              <p className="mt-3 hidden text-xs text-muted-foreground lg:block">
                Takes a few seconds. Nothing is booked until you confirm.
              </p>
            </div>
          </aside>
          {/* Mobile action bar, sits above the bottom navigation */}
          <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 p-3 backdrop-blur md:bottom-0 lg:hidden">
            <Button size="lg" className="w-full" onClick={calculate}>
              <Route /> Plan my route
            </Button>
          </div>
          <div className="h-16 lg:hidden" aria-hidden />
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {loading && (
            <div className="space-y-4" aria-live="polite">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Finding the best route and suppliers…
              </p>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
              <Skeleton className="h-80" />
            </div>
          )}

          {!loading && failure && (
            <Alert variant="destructive">
              <AlertTriangle />
              <AlertTitle>We couldn&apos;t build this trip</AlertTitle>
              <AlertDescription className="space-y-3">
                <p>
                  {failure.error}.{" "}
                  {failure.alternative && trip.budget > 0 &&
                    `The cheapest workable version costs ${aed(failure.alternative.total)}. Raise your budget or remove some items.`}
                  {failure.short?.length
                    ? ` Not enough stock for: ${failure.short.map((k) => state.products[k]?.name ?? k).join(", ")}.`
                    : ""}
                </p>
                <Button variant="outline" size="sm" onClick={() => setView("build")}>
                  <ArrowLeft /> Edit trip
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {!loading && plan && (
            <>
              {stale && (
                <Alert>
                  <RefreshCw />
                  <AlertTitle>Your trip changed</AlertTitle>
                  <AlertDescription className="flex flex-wrap items-center gap-3">
                    This plan is out of date.
                    <Button size="sm" onClick={calculate}>
                      Recalculate
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
              <PlanResults plan={plan} />
              <div className="flex flex-col-reverse gap-3 rounded-xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
                <Button variant="outline" onClick={() => setView("build")}>
                  <ArrowLeft /> Edit trip
                </Button>
                <div className="flex flex-col gap-1 sm:items-end">
                  {account?.role === "visitor" ? (
                    <Button size="lg" className="rounded-full px-6" disabled={!!stale} onClick={() => setCheckout(true)}>
                      Book this trip · {aed(plan.total)}
                    </Button>
                  ) : (
                    <Link
                      href="/account?next=/trip&reason=book"
                      className={buttonVariants({ size: "lg", className: "rounded-full px-6" })}
                    >
                      Sign in to book · {aed(plan.total)}
                    </Link>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {account?.role === "visitor"
                      ? "Pay suppliers at pickup. Follow every order in Bookings."
                      : "Your trip stays saved while you sign in."}
                  </span>
                </div>
              </div>
              <CheckoutDialog
                open={checkout}
                onOpenChange={setCheckout}
                trip={trip}
                plan={plan}
                onReplan={calculate}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
