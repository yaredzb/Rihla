"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, Lock, Minus, Plus, Trash2 } from "lucide-react";
import { PlaceImage } from "@/components/place-image";
import { SupplyPicker } from "@/components/trip/supply-picker";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { aed, duration } from "@/lib/format";
import { priorities, priorityOf } from "@/lib/trip";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

function Section({
  step,
  title,
  description,
  action,
  children,
}: {
  step: number;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border bg-card">
      <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
        <div className="flex gap-3">
          <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-garnet text-xs font-semibold text-paper">
            {step}
          </span>
          <div>
            <h2 className="font-serif text-xl">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Stepper({
  value,
  onChange,
  min = 0,
  max = 500,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  return (
    <div className="inline-flex items-center rounded-lg border" role="group" aria-label={label}>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label={`Decrease ${label}`}
        className="rounded-r-none"
      >
        <Minus />
      </Button>
      <span className="w-8 text-center text-sm font-medium tabular-nums" aria-live="polite">
        {value}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => onChange(Math.min(max, value + 1))}
        aria-label={`Increase ${label}`}
        className="rounded-l-none"
      >
        <Plus />
      </Button>
    </div>
  );
}

export function TripBuilder() {
  const { state, town } = useData();
  const { trip, update, removeStop, moveStop, setQty, addStop } = useTrip();
  if (!state) return null;

  const notInTrip = Object.values(state.places).filter((p) => !trip.stops.includes(p.id));
  const vendorName = (id?: string) => state.vendors.find((v) => v.id === id)?.name;
  const priority = priorityOf(trip.weights);

  return (
    <div className="space-y-5">
      <Section step={1} title="Who's going and when" description="Used to price visits and check the route fits your days.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3">
            <Label>Travellers</Label>
            <Stepper label="travellers" value={trip.people} min={1} max={60} onChange={(n) => update({ people: n })} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label>Days</Label>
            <Stepper label="days" value={trip.days} min={1} max={14} onChange={(n) => update({ days: n })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="origin">Starting from</Label>
            <Select value={String(trip.origin)} onValueChange={(v) => update({ origin: Number(v) })}>
              <SelectTrigger id="origin" className="w-full">
                <SelectValue>{(v: string) => town(Number(v))}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {state.towns.slice(0, 5).map((t, i) => (
                  <SelectItem key={t} value={String(i)}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="end">Staying in / ending at</Label>
            <Select value={String(trip.end)} onValueChange={(v) => update({ end: Number(v) })}>
              <SelectTrigger id="end" className="w-full">
                <SelectValue>{(v: string) => town(Number(v))}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {state.towns.slice(1, 6).map((t, i) => (
                  <SelectItem key={t} value={String(i + 1)}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="budget">Budget (AED)</Label>
            <Input
              id="budget"
              type="number"
              inputMode="numeric"
              min={0}
              placeholder="No limit"
              value={trip.budget ? trip.budget / 100 : ""}
              onChange={(e) => update({ budget: Math.max(0, Math.round(Number(e.target.value || 0) * 100)) })}
            />
            <p className="text-xs text-muted-foreground">Leave empty for no limit.</p>
          </div>
          <label className="flex items-start justify-between gap-3 rounded-lg border p-3">
            <span>
              <span className="text-sm font-medium">Step-free access</span>
              <span className="block text-xs text-muted-foreground">Only plan places marked accessible.</span>
            </span>
            <Switch checked={trip.accessible} onCheckedChange={(v) => update({ accessible: Boolean(v) })} />
          </label>
        </div>
      </Section>

      <Section
        step={2}
        title="Places to visit"
        description="RIHLA will choose the best order. Arrows set your preference for display."
        action={
          <Link href="/discover" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Find nearby
          </Link>
        }
      >
        {trip.stops.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center">
            <p className="text-sm text-muted-foreground">No places yet.</p>
            <div className="mt-3 flex justify-center gap-2">
              <Link href="/discover" className={buttonVariants({ size: "sm" })}>
                Discover places
              </Link>
              <Link href="/#places" className={buttonVariants({ size: "sm", variant: "outline" })}>
                Browse all
              </Link>
            </div>
          </div>
        ) : (
          <ul className="divide-y">
            {trip.stops.map((id, i) => {
              const p = state.places[id];
              if (!p) return null;
              return (
                <li key={id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <PlaceImage pic={p.pic} label={p.name} ar={p.ar} credit={false} className="size-14 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/places/${id}`} className="font-medium hover:underline underline-offset-4">
                      {p.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {town(p.town)} · {duration(p.minutes)} · {p.price ? `${aed(p.price)} per person` : "Free"}
                      {trip.accessible && !p.accessible && (
                        <span className="ml-1 text-destructive">· Not step-free</span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center">
                    <Button variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => moveStop(id, -1)} aria-label={`Move ${p.name} up`}>
                      <ArrowUp />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={i === trip.stops.length - 1}
                      onClick={() => moveStop(id, 1)}
                      aria-label={`Move ${p.name} down`}
                    >
                      <ArrowDown />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => removeStop(id)} aria-label={`Remove ${p.name}`}>
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {notInTrip.length > 0 && (
          <div className="mt-4">
            <Select value={null} onValueChange={(v) => v && addStop(String(v))}>
              <SelectTrigger className="w-full sm:w-72" aria-label="Add a place">
                <SelectValue placeholder="+ Add a place from the list" />
              </SelectTrigger>
              <SelectContent>
                {notInTrip.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} · {town(p.town)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </Section>

      <Section
        step={3}
        title="Supplies to pick up"
        description="Optional. Based on your places, from local suppliers along your route."
      >
        {trip.lines.length > 0 && (
          <ul className="mb-6 divide-y rounded-2xl border px-4 py-1">
            {trip.lines.map((l) => {
              const p = state.products[l.item];
              if (!p) return null;
              return (
                <li key={l.item} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {p.name} <span className="text-sm font-normal text-muted-foreground">· {p.unit}</span>
                    </p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      {l.vendor ? (
                        <>
                          <Lock className="size-3" /> From {vendorName(l.vendor) ?? l.vendor}
                          <button
                            className="ml-1 underline hover:text-foreground"
                            onClick={() =>
                              update((t) => ({
                                lines: t.lines.map((x) => (x.item === l.item ? { ...x, vendor: "" } : x)),
                              }))
                            }
                          >
                            Let RIHLA choose
                          </button>
                        </>
                      ) : (
                        <>Best supplier chosen when you plan{p.ref ? ` · typically ${aed(p.ref)}` : ""}</>
                      )}
                    </p>
                  </div>
                  <Stepper label={p.name} value={l.qty} onChange={(n) => setQty(l.item, n)} />
                </li>
              );
            })}
          </ul>
        )}
        <SupplyPicker />
      </Section>

      <Section step={4} title="What matters most?" description="RIHLA weighs suppliers and route by this.">
        <div role="radiogroup" aria-label="Planning priority" className="grid gap-2 sm:grid-cols-2">
          {priorities.map((p) => (
            <button
              key={p.id}
              role="radio"
              aria-checked={priority === p.id}
              onClick={() => update({ weights: [...p.weights] })}
              className={cn(
                "rounded-lg border p-3 text-left transition-colors hover:bg-muted/60",
                priority === p.id && "border-primary bg-primary/[0.04] ring-1 ring-primary",
              )}
            >
              <span className="flex items-center justify-between text-sm font-medium">
                {p.label}
                {p.id === "balanced" && <Badge variant="secondary">Default</Badge>}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{p.hint}</span>
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}
