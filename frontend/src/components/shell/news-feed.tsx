"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bell, CalendarDays, Handshake, MapPin, Tag } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { buildFeed, type FeedItem } from "@/lib/feed";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

const SEEN = "rihla:feed-seen";
const PREFS = "rihla:feed-prefs";
const icons = { event: CalendarDays, offer: Tag, partner: Handshake };
const FILTERS: { id: "all" | FeedItem["kind"]; label: string }[] = [
  { id: "all", label: "All" },
  { id: "event", label: "Events" },
  { id: "offer", label: "Offers" },
  { id: "partner", label: "Partners" },
];
type Prefs = { filter: (typeof FILTERS)[number]["id"]; nearTrip: boolean };

export function NewsFeed({ tone = "brand" }: { tone?: "brand" | "light" }) {
  const { state, community } = useData();
  const { trip } = useTrip();
  const all = useMemo(() => buildFeed(state, community), [state, community]);
  const [seen, setSeen] = useState<string[]>([]);
  const [prefs, setPrefs] = useState<Prefs>({ filter: "all", nearTrip: true });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      setSeen(JSON.parse(localStorage.getItem(SEEN) ?? "[]"));
      const p = JSON.parse(localStorage.getItem(PREFS) ?? "null");
      if (p) setPrefs((d) => ({ ...d, ...p }));
    } catch {
      /* ignore */
    }
  }, []);

  function savePrefs(p: Prefs) {
    setPrefs(p);
    localStorage.setItem(PREFS, JSON.stringify(p));
  }

  // Towns the visitor is heading to: their stops and where they stay.
  const tripTowns = useMemo(() => {
    const t = new Set<number>();
    for (const s of trip.stops) {
      const town = state?.places[s]?.town;
      if (town != null) t.add(town);
    }
    if (trip.stops.length && trip.end) t.add(trip.end);
    return t;
  }, [trip.stops, trip.end, state]);

  const near = (f: FeedItem) => f.town != null && tripTowns.has(f.town);
  const useNear = prefs.nearTrip && tripTowns.size > 0;
  const feed = all
    .filter((f) => prefs.filter === "all" || f.kind === prefs.filter)
    .sort((a, b) => (useNear ? Number(near(b)) - Number(near(a)) : 0) || a.sort - b.sort);

  const unread = all.filter((f) => !seen.includes(f.id)).length;

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (o) {
      const ids = all.map((f) => f.id);
      setSeen(ids);
      localStorage.setItem(SEEN, JSON.stringify(ids));
    }
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        aria-label={unread ? `What's on, ${unread} new` : "What's on"}
        className={cn(
          "relative grid size-9 place-items-center rounded-full transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          tone === "light" ? "text-paper hover:bg-paper/10" : "text-foreground hover:bg-secondary",
        )}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-copper px-1 text-[10px] font-semibold text-paper">
            {unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(400px,calc(100vw-2rem))] gap-0 p-0">
        <div className="space-y-3 border-b px-4 py-3">
          <div>
            <p className="font-serif text-xl">What&apos;s on</p>
            <p className="text-xs text-muted-foreground">Festivals, seasons and offers across Al Dhafra</p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Show">
            {FILTERS.map((f) => {
              const n = f.id === "all" ? all.length : all.filter((x) => x.kind === f.id).length;
              return (
                <button
                  key={f.id}
                  role="radio"
                  aria-checked={prefs.filter === f.id}
                  onClick={() => savePrefs({ ...prefs, filter: f.id })}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    prefs.filter === f.id ? "border-ink bg-ink text-paper" : "text-muted-foreground hover:bg-secondary",
                  )}
                >
                  {f.label} <span className="opacity-60">{n}</span>
                </button>
              );
            })}
          </div>
          <label className="flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5 text-garnet" />
              {tripTowns.size ? "Show what's near my trip first" : "Add places to your trip to see what's near them"}
            </span>
            <Switch
              size="sm"
              checked={useNear}
              disabled={!tripTowns.size}
              onCheckedChange={(v) => savePrefs({ ...prefs, nearTrip: v })}
            />
          </label>
        </div>
        <ul className="max-h-[55vh] divide-y overflow-y-auto">
          {feed.length === 0 && <li className="p-4 text-sm text-muted-foreground">Nothing here right now.</li>}
          {feed.map((f) => {
            const Icon = icons[f.kind];
            return (
              <li key={f.id}>
                <Link href={f.href} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 transition-colors hover:bg-secondary/60">
                  <span
                    className={cn(
                      "mt-0.5 grid size-9 shrink-0 place-items-center rounded-full",
                      f.live ? "bg-garnet text-paper" : "bg-secondary text-ink",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{f.title}</span>
                      <span className={cn("shrink-0 text-[11px] font-medium", f.live ? "text-copper" : "text-muted-foreground")}>{f.when}</span>
                    </span>
                    <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{f.body}</span>
                    {useNear && near(f) && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-opal/60 px-2 py-0.5 text-[10px] font-medium text-ink">
                        <MapPin className="size-3" /> Near your trip · {state?.towns[f.town!]}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link
          href="/#calendar"
          onClick={() => setOpen(false)}
          className="flex items-center justify-center gap-1.5 border-t px-4 py-3 text-sm font-medium text-garnet hover:bg-secondary/60"
        >
          <CalendarDays className="size-4" /> Open the full calendar
        </Link>
      </PopoverContent>
    </Popover>
  );
}
