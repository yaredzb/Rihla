"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Check, ChefHat, Loader2, MapPin, MessageSquare, Package, PackageCheck, RefreshCw, Star, XCircle } from "lucide-react";
import { toast } from "sonner";
import { RateDialog } from "@/components/listing/rate-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { aed, clock, duration } from "@/lib/format";
import type { Booking, BookingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";

const STEPS: { key: BookingStatus; label: string; icon: typeof Package }[] = [
  { key: "Received", label: "Received", icon: Package },
  { key: "Preparing", label: "Preparing", icon: ChefHat },
  { key: "Ready", label: "Ready for pickup", icon: PackageCheck },
  { key: "Completed", label: "Collected", icon: Check },
];

function overall(b: Booking) {
  if (b.cancelled) return { label: "Cancelled", tone: "muted" as const };
  const v = Object.entries(b.status).filter(([k]) => k !== "host").map(([, s]) => s);
  if (v.length && v.every((s) => s === "Completed")) return { label: "Completed", tone: "done" as const };
  if (v.some((s) => s === "Ready")) return { label: "Ready for pickup", tone: "ready" as const };
  if (v.some((s) => s === "Preparing")) return { label: "Being prepared", tone: "active" as const };
  return { label: "Confirmed", tone: "active" as const };
}

export default function BookingsPage() {
  const { account, loading, state, community } = useData();
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [rate, setRate] = useState<{ target: string; name: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await api<Booking[]>("community/bookings"));
    } catch {
      setRows([]);
    }
  }, []);

  useEffect(() => {
    if (account) load();
  }, [account, load]);

  // Suppliers update orders from their workspace; refresh while the page is open.
  useEffect(() => {
    if (!account) return;
    const t = window.setInterval(load, 20000);
    return () => window.clearInterval(t);
  }, [account, load]);

  if (loading) return null;
  if (!account) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <CalendarCheck className="mx-auto size-10 text-garnet" />
        <h1 className="mt-4 text-4xl">Your bookings</h1>
        <p className="mt-3 text-muted-foreground">
          Sign in to book trips and follow each supplier as they prepare your order.
        </p>
        <Link href="/account?next=/bookings" className={cn(buttonVariants({ size: "lg" }), "mt-8 rounded-full px-8")}>
          Sign in
        </Link>
      </div>
    );
  }

  const reviewed = new Set((community?.reviews ?? []).filter((r) => r.author === account.name).map((r) => r.target));
  const bizName = (id: string) => community?.businesses.find((b) => b.id === id)?.name ?? state?.vendors.find((v) => v.id === id)?.name ?? id;

  async function cancel(id: string) {
    setBusy(id);
    try {
      await api("community/bookings/cancel", { id });
      toast.success("Booking cancelled");
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-copper uppercase">Hello, {account.name}</p>
          <h1 className="mt-2 text-4xl sm:text-5xl">Your bookings</h1>
          <p className="mt-2 text-muted-foreground">Follow each pickup as suppliers prepare it, then rate where you went.</p>
        </div>
        <Button variant="outline" onClick={load}>
          <RefreshCw /> Refresh
        </Button>
      </header>

      <div className="mt-10 space-y-6">
        {rows === null ? (
          <>
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </>
        ) : rows.length === 0 ? (
          <div className="rounded-3xl border border-dashed p-12 text-center">
            <p className="font-serif text-2xl">No bookings yet</p>
            <p className="mt-2 text-muted-foreground">Plan a trip, then select Reserve on the Route & cost step.</p>
            <Link href="/trip" className={cn(buttonVariants({ size: "lg" }), "mt-6 rounded-full")}>
              Go to My trip
            </Link>
          </div>
        ) : (
          rows.map((b) => {
            const o = overall(b);
            const vendors = Array.from(new Set(b.plan.items.map((x) => x.vendor)));
            const stops = b.trip.stops.map((s) => state?.places[s]).filter(Boolean);
            const done = o.tone === "done";
            const cancellable = !b.cancelled && Object.values(b.status).every((s) => s === "Received" || s === "Booked");
            return (
              <article key={b.id} className="overflow-hidden rounded-3xl border bg-card">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-ink px-6 py-4 text-paper">
                  <div>
                    <p className="font-serif text-2xl">
                      {stops.length ? stops.map((p) => p!.name).join(" · ") : "Supplies pickup"}
                    </p>
                    <p className="text-xs text-paper/60">
                      Booked {new Date(b.created * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · #
                      {b.id.slice(0, 6).toUpperCase()}
                    </p>
                  </div>
                  <Badge
                    className={cn(
                      o.tone === "done" && "bg-opal text-ink",
                      o.tone === "ready" && "bg-copper text-paper",
                      o.tone === "active" && "bg-paper text-garnet",
                      o.tone === "muted" && "bg-paper/20 text-paper",
                    )}
                  >
                    {o.label}
                  </Badge>
                </header>

                <div className="grid gap-6 p-6 md:grid-cols-[1fr_220px]">
                  <div className="space-y-6">
                    {vendors.map((v) => {
                      const status = b.status[v] ?? "Received";
                      const idx = STEPS.findIndex((s) => s.key === status);
                      const items = b.plan.items.filter((x) => x.vendor === v);
                      return (
                        <section key={v}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-medium">
                              <Link href={`/businesses/${v}`} className="hover:underline">
                                {bizName(v)}
                              </Link>
                            </h3>
                            <span className="text-sm text-muted-foreground">
                              {items.map((x) => `${x.qty} × ${state?.products[x.item]?.name}`).join(", ")} · pickup in{" "}
                              {state?.towns[items[0]?.pickup ?? 0]}
                            </span>
                          </div>
                          {status === "Cancelled" ? (
                            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                              <XCircle className="size-4" /> Cancelled
                            </p>
                          ) : (
                            <ol className="mt-3 grid grid-cols-4 gap-1" aria-label={`Progress: ${status}`}>
                              {STEPS.map((s, i) => (
                                <li key={s.key} className="flex flex-col gap-1.5">
                                  <span className={cn("h-1.5 rounded-full", i <= idx ? "bg-garnet" : "bg-muted")} />
                                  <span className={cn("flex items-center gap-1 text-[11px]", i <= idx ? "text-foreground" : "text-muted-foreground")}>
                                    <s.icon className="size-3" /> {s.label}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          )}
                          {status !== "Cancelled" && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <Button
                                size="sm"
                                variant={status === "Completed" && !reviewed.has(`business:${v}`) ? "default" : "outline"}
                                className="rounded-full"
                                onClick={() => setRate({ target: `business:${v}`, name: bizName(v) })}
                              >
                                <Star className={reviewed.has(`business:${v}`) ? "fill-current" : ""} />
                                {reviewed.has(`business:${v}`) ? "Edit your rating" : `Rate ${bizName(v)}`}
                              </Button>
                              {status === "Completed" && !reviewed.has(`business:${v}`) && (
                                <span className="text-xs text-copper">Collected. How was it?</span>
                              )}
                            </div>
                          )}
                        </section>
                      );
                    })}

                    {stops.length > 0 && (
                      <section>
                        <h3 className="text-sm font-medium text-muted-foreground">Places on this trip</h3>
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {stops.map((p) => (
                            <li key={p!.id}>
                              {done && !reviewed.has(`place:${p!.id}`) ? (
                                <Button size="sm" variant="outline" onClick={() => setRate({ target: `place:${p!.id}`, name: p!.name })}>
                                  <Star /> Rate {p!.name}
                                </Button>
                              ) : (
                                <Link href={`/places/${p!.id}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
                                  <MapPin /> {p!.name}
                                  {reviewed.has(`place:${p!.id}`) && <Check className="text-emerald-700" />}
                                </Link>
                              )}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>

                  <aside className="space-y-3 rounded-2xl bg-secondary/60 p-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total</span>
                      <span className="font-semibold">{aed(b.plan.total)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Travellers</span>
                      <span>{b.trip.people}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duration</span>
                      <span>{duration(b.plan.route.minutes)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Leave</span>
                      <span>{clock(0)} from {state?.towns[b.plan.route.nodes[0] ?? 0]}</span>
                    </div>
                    <div className="space-y-2 border-t pt-3">
                      <Link href={`/messages`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}>
                        <MessageSquare /> Message a supplier
                      </Link>
                      {cancellable && (
                        <Button variant="ghost" size="sm" className="w-full text-destructive" disabled={busy === b.id} onClick={() => cancel(b.id)}>
                          {busy === b.id && <Loader2 className="animate-spin" />} Cancel booking
                        </Button>
                      )}
                    </div>
                  </aside>
                </div>
              </article>
            );
          })
        )}
      </div>

      <RateDialog target={rate?.target} name={rate?.name ?? ""} open={!!rate} onOpenChange={(o) => !o && setRate(null)} />
    </div>
  );
}
