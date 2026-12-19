"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarPlus, ChevronDown, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { RegionalEvent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const REGIONS = [
  { id: "Oasis", label: "Liwa Oasis" },
  { id: "Sands", label: "Dunes" },
  { id: "Coast", label: "Coast" },
  { id: "Heartland", label: "Madinat Zayed" },
];
const BARS = ["bg-garnet", "bg-copper", "bg-ink", "bg-[#2f6f6a]", "bg-[#8a6a2f]", "bg-[#5b3d6e]"];

const pad = (n: number) => String(n).padStart(2, "0");

function downloadIcs(e: RegionalEvent, year: number) {
  const start = e.start ?? `${year}-${pad(e.months[0]!)}-01`;
  const end = e.end ? new Date(e.end + "T00:00:00") : new Date(year, e.months.at(-1)!, 0);
  end.setDate(end.getDate() + 1); // DTEND is exclusive
  const day = (d: string) => d.replace(/-/g, "");
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RIHLA//Al Dhafra calendar//EN",
    "BEGIN:VEVENT",
    `UID:${e.id}-${year}@rihla`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${day(start)}`,
    `DTEND;VALUE=DATE:${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}`,
    `SUMMARY:${e.name}`,
    `DESCRIPTION:${e.detail.replace(/\n/g, " ")}${e.confirmed ? "" : " Dates vary - check before travelling."}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
  Object.assign(document.createElement("a"), { href: url, download: `${e.id}.ics` }).click();
  URL.revokeObjectURL(url);
}

/** Year-at-a-glance calendar of regional events, a section of the Explore page (#calendar). */
export function RegionCalendar() {
  const { state } = useData();
  const { addStop, hasStop } = useTrip();
  const [region, setRegion] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  if (!state) {
    return (
      <section id="calendar" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-28 sm:px-6">
        <Skeleton className="h-72 rounded-3xl" />
      </section>
    );
  }

  const today = new Date(state.today + "T00:00:00");
  const year = today.getFullYear();
  // Position of today across the 12 columns
  const todayPct = ((today.getMonth() + (today.getDate() - 1) / new Date(year, today.getMonth() + 1, 0).getDate()) / 12) * 100;
  const events = state.events.filter((e) => !region || state.places[e.place]?.region === region);
  const colour = (e: RegionalEvent) => BARS[state.events.indexOf(e) % BARS.length];
  const onNow = (e: RegionalEvent) => e.months.includes(today.getMonth() + 1);

  return (
    <section id="calendar" aria-labelledby="calendar-title" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-28 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium tracking-[0.25em] text-copper uppercase">Regional calendar</p>
          <h2 id="calendar-title" className="mt-3 text-4xl sm:text-5xl">
            What&apos;s on in Al Dhafra
          </h2>
          <p className="mt-3 max-w-xl text-muted-foreground">
            Festivals, harvests and seasons through the year. Select one to add it to your trip or your own calendar.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Region">
          {[{ id: null, label: "All regions" }, ...REGIONS].map((r) => (
            <button
              key={r.label}
              role="radio"
              aria-checked={region === r.id}
              onClick={() => setRegion(r.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                region === r.id ? "border-ink bg-ink text-paper" : "bg-card text-muted-foreground hover:bg-secondary",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </header>

      <div className="mt-10 overflow-x-auto rounded-3xl border bg-card p-5 sm:p-6">
        <div className="min-w-[760px]">
          {/* Month header */}
          <div className="grid grid-cols-[220px_1fr] text-xs text-muted-foreground">
            <span />
            <div className="grid grid-cols-12">
              {MONTHS.map((m, i) => (
                <span key={m} className={cn("rounded-md py-1 text-center font-medium", i === today.getMonth() && "bg-secondary text-foreground")}>
                  {m}
                </span>
              ))}
            </div>
          </div>

          <ul className="relative mt-2">
            {/* Today marker */}
            <li aria-hidden className="pointer-events-none absolute inset-y-0 left-[220px] right-0">
              <span className="absolute inset-y-0 w-px bg-garnet/60" style={{ left: `${todayPct}%` }}>
                <span className="absolute -top-1 -translate-x-1/2 rounded-full bg-garnet px-1.5 text-[9px] font-semibold text-paper">Today</span>
              </span>
            </li>
            {events.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">Nothing listed for this region yet.</li>}
            {events.map((e) => {
              const place = state.places[e.place];
              const expanded = open === e.id;
              return (
                <li key={e.id} className="border-b last:border-0">
                  <button
                    onClick={() => setOpen(expanded ? null : e.id)}
                    aria-expanded={expanded}
                    className="grid w-full grid-cols-[220px_1fr] items-center py-2.5 text-left"
                  >
                    <span className="flex items-center gap-2 pr-4">
                      <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} />
                      <span className="truncate text-sm font-medium">{e.name}</span>
                      {onNow(e) && <span className="shrink-0 rounded-full bg-copper px-1.5 py-0.5 text-[10px] font-semibold text-paper">On now</span>}
                    </span>
                    <span className="grid h-3.5 grid-cols-12 overflow-hidden rounded-full bg-muted/70">
                      {MONTHS.map((_, i) => (
                        <span key={i} className={cn(e.months.includes(i + 1) && colour(e))} />
                      ))}
                    </span>
                  </button>
                  {expanded && (
                    <div className="mb-3 ml-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-secondary/50 p-4">
                      <div className="min-w-0 flex-1 basis-80">
                        <p className="text-sm">
                          <span className="font-medium">{e.when}</span>
                          {!e.confirmed && <span className="text-muted-foreground"> · dates vary by year</span>}
                          <span lang="ar" className="ml-2 text-muted-foreground">{e.ar}</span>
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{e.detail}</p>
                        {place && (
                          <Link href={`/places/${place.id}`} className="mt-1.5 inline-flex items-center gap-1 text-sm text-garnet hover:underline">
                            <MapPin className="size-3.5" /> {place.name}
                          </Link>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {place && (
                          <Button
                            size="sm"
                            className="rounded-full"
                            disabled={hasStop(place.id)}
                            onClick={() => {
                              addStop(place.id);
                              toast.success(`${place.name} added to your trip`);
                            }}
                          >
                            {hasStop(place.id) ? "In your trip" : <><Plus /> Add to trip</>}
                          </Button>
                        )}
                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => downloadIcs(e, year)}>
                          <CalendarPlus /> Add to my calendar
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
