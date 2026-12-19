"use client";

import { useEffect, useRef, useState } from "react";
import { maplibregl } from "@/lib/maplibre";
import legs from "@/data/legs.json";
import { RouteMap } from "@/components/route-map";
import { useData } from "@/providers/data-provider";

export type MapPoint = {
  key: string; // "place:farm" or "business:palm"
  type: "place" | "business";
  name: string;
  lng: number;
  lat: number;
  order?: number; // position in the trip, 1-based
  pickup?: boolean;
};

const STYLE = "https://tiles.openfreemap.org/styles/positron";

/** Spread entities in the same town around the town centre so pins don't overlap. */
export function layout(
  items: { key: string; type: "place" | "business"; name: string; town: number; lat?: number | null; lng?: number | null }[],
  coords: [number, number][],
) {
  const byTown = new Map<number, typeof items>();
  items.forEach((it) => byTown.set(it.town, [...(byTown.get(it.town) ?? []), it]));
  const out: Record<string, [number, number]> = {};
  byTown.forEach((group, town) => {
    const [lng, lat] = coords[town]!;
    const r = town === 3 || town === 6 ? 0.018 : 0.03;
    group.forEach((it, i) => {
      if (it.lat != null && it.lng != null) {
        out[it.key] = [it.lng, it.lat];
        return;
      }
      if (group.length === 1) return void (out[it.key] = [lng, lat]);
      const a = (i / group.length) * Math.PI * 2 + (town * Math.PI) / 7;
      out[it.key] = [lng + Math.cos(a) * r * 1.15, lat + Math.sin(a) * r];
    });
  });
  return out;
}

function pinElement(p: MapPoint, selected: boolean, onClick: () => void) {
  const el = document.createElement("button");
  el.type = "button";
  el.setAttribute("aria-label", `${p.name}${p.order ? `, stop ${p.order} in your trip` : ""}`);
  el.className = "rihla-pin";
  el.dataset.type = p.type;
  if (p.order) el.dataset.inTrip = "true";
  if (p.pickup) el.dataset.pickup = "true";
  if (selected) el.dataset.selected = "true";
  el.innerHTML = `<span class="rihla-pin-dot">${p.order ?? (p.type === "business" ? "◆" : "")}</span><span class="rihla-pin-label">${p.name.replace(/</g, "&lt;")}</span>`;
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  return el;
}

export function ExploreMap({
  points,
  selected,
  onSelect,
  routeTowns,
  focus,
  fitKeys,
}: {
  points: MapPoint[];
  selected?: string;
  onSelect: (key: string) => void;
  routeTowns: number[];
  focus?: [number, number];
  fitKeys?: string[];
}) {
  const { state } = useData();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Create the map once.
  useEffect(() => {
    if (!box.current || map.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      style: STYLE,
      center: [53.45, 23.55],
      zoom: 7.2,
      attributionControl: { compact: true },
      cooperativeGestures: false,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    const timer = window.setTimeout(() => !m.isStyleLoaded() && setFailed(true), 10000);
    m.on("load", () => {
      window.clearTimeout(timer);
      m.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        paint: { "line-color": "#f3f3ef", "line-width": 8 },
        layout: { "line-join": "round", "line-cap": "round" },
      });
      m.addLayer({
        id: "route",
        type: "line",
        source: "route",
        paint: { "line-color": "#471d30", "line-width": 4 },
        layout: { "line-join": "round", "line-cap": "round" },
      });
      setReady(true);
    });
    m.on("error", () => !m.isStyleLoaded() && setFailed(true));
    map.current = m;
    return () => {
      window.clearTimeout(timer);
      m.remove();
      map.current = null;
    };
  }, []);

  // Pins
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = points.map((p) =>
      new maplibregl.Marker({ element: pinElement(p, p.key === selected, () => onSelect(p.key)), anchor: "center" })
        .setLngLat([p.lng, p.lat])
        .addTo(m),
    );
  }, [points, selected, onSelect, ready]);

  // Route line
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !state) return;
    const coords = state.coords;
    const line =
      routeTowns.length > 1
        ? routeTowns.slice(1).flatMap((n, i) => (legs as Record<string, number[][]>)[`${routeTowns[i]}-${n}`] ?? [coords[routeTowns[i]!]!, coords[n]!])
        : [];
    (m.getSource("route") as maplibregl.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: line.length ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } }] : [],
    });
  }, [routeTowns, ready, state]);

  // Camera
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !focus) return;
    const pad = window.innerWidth >= 1024 ? { left: 440, right: 60, top: 60, bottom: 60 } : 40;
    m.easeTo({ center: focus, zoom: Math.max(m.getZoom(), 9), padding: pad, duration: 900 });
  }, [focus, ready]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !fitKeys?.length) return;
    const pts = points.filter((p) => fitKeys.includes(p.key));
    if (!pts.length) return;
    const b = new maplibregl.LngLatBounds();
    pts.forEach((p) => b.extend([p.lng, p.lat]));
    const pad = window.innerWidth >= 1024 ? { left: 460, right: 80, top: 80, bottom: 80 } : 50;
    m.fitBounds(b, { padding: pad, maxZoom: 10, duration: 900 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKeys?.join(), ready]);

  if (failed) {
    return (
      <div className="grid h-full place-items-center bg-[#dfe9ea] p-4">
        <RouteMap nodes={routeTowns} className="aspect-[605/520] w-full max-w-2xl" />
      </div>
    );
  }
  return <div ref={box} className="h-full w-full" />;
}
