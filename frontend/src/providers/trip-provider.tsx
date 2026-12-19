"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { emptyTrip } from "@/lib/trip";
import type { Trip } from "@/lib/types";

const KEY = "rihla:trip:v2";

type TripContext = {
  trip: Trip;
  ready: boolean;
  update: (patch: Partial<Trip> | ((t: Trip) => Partial<Trip>)) => void;
  replace: (t: Trip) => void;
  addStop: (id: string) => void;
  removeStop: (id: string) => void;
  moveStop: (id: string, delta: number) => void;
  setQty: (item: string, qty: number) => void;
  hasStop: (id: string) => boolean;
  count: number;
};

const Ctx = createContext<TripContext | null>(null);

export function TripProvider({ children }: { children: React.ReactNode }) {
  const [trip, setTrip] = useState<Trip>(emptyTrip);
  const [ready, setReady] = useState(false);

  // Guest drafts live in this browser only.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setTrip({ ...emptyTrip, ...JSON.parse(saved) });
    } catch {
      /* ignore corrupt draft */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(trip));
  }, [trip, ready]);

  const update = useCallback<TripContext["update"]>((patch) => {
    setTrip((t) => ({ ...t, ...(typeof patch === "function" ? patch(t) : patch) }));
  }, []);

  const value = useMemo<TripContext>(
    () => ({
      trip,
      ready,
      update,
      replace: (t) => setTrip(t),
      addStop: (id) =>
        setTrip((t) => (t.stops.includes(id) || t.stops.length >= 14 ? t : { ...t, stops: [...t.stops, id] })),
      removeStop: (id) => setTrip((t) => ({ ...t, stops: t.stops.filter((s) => s !== id) })),
      moveStop: (id, delta) =>
        setTrip((t) => {
          const i = t.stops.indexOf(id);
          const j = i + delta;
          if (i < 0 || j < 0 || j >= t.stops.length) return t;
          const stops = [...t.stops];
          [stops[i], stops[j]] = [stops[j]!, stops[i]!];
          return { ...t, stops };
        }),
      setQty: (item, qty) =>
        setTrip((t) => {
          const rest = t.lines.filter((l) => l.item !== item);
          if (qty <= 0) return { ...t, lines: rest };
          const old = t.lines.find((l) => l.item === item);
          const line = { ...old, item, qty: Math.min(500, qty), receipt: null };
          return { ...t, lines: old ? t.lines.map((l) => (l.item === item ? line : l)) : [...rest, line] };
        }),
      hasStop: (id) => trip.stops.includes(id),
      count: trip.stops.length + trip.lines.length,
    }),
    [trip, ready, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTrip() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTrip must be used inside TripProvider");
  return ctx;
}
