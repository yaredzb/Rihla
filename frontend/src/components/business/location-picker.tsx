"use client";

import { useEffect, useRef, useState } from "react";
import { maplibregl } from "@/lib/maplibre";
import { MapPin } from "lucide-react";
import { useData } from "@/providers/data-provider";

const STYLE = "https://tiles.openfreemap.org/styles/positron";

/** Click (or drag the pin) to set a business location inside Al Dhafra. */
export function LocationPicker({
  value,
  onChange,
}: {
  value: { lat: number; lng: number } | null;
  onChange: (v: { lat: number; lng: number }) => void;
}) {
  const { state } = useData();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const pin = useRef<maplibregl.Marker | null>(null);
  const [failed, setFailed] = useState(false);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });

  useEffect(() => {
    if (!box.current || map.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      style: STYLE,
      center: value ? [value.lng, value.lat] : [53.55, 23.45],
      zoom: value ? 10 : 7,
      maxBounds: [
        [51, 22],
        [56.5, 25.5],
      ],
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("error", () => !m.isStyleLoaded() && setFailed(true));

    const el = document.createElement("div");
    el.innerHTML =
      '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 43C17 43 32 27 32 16A15 15 0 0 0 2 16C2 27 17 43 17 43Z" fill="#471d30" stroke="#f3f3ef" stroke-width="2"/><circle cx="17" cy="16" r="5.5" fill="#f3f3ef"/></svg>';
    const marker = new maplibregl.Marker({ element: el, anchor: "bottom", draggable: true });
    marker.on("dragend", () => {
      const p = marker.getLngLat();
      change.current({ lat: +p.lat.toFixed(5), lng: +p.lng.toFixed(5) });
    });
    if (value) marker.setLngLat([value.lng, value.lat]).addTo(m);
    pin.current = marker;

    m.on("click", (e) => {
      marker.setLngLat(e.lngLat).addTo(m);
      change.current({ lat: +e.lngLat.lat.toFixed(5), lng: +e.lngLat.lng.toFixed(5) });
    });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nearest town label (matches the server's rule)
  const nearest =
    value && state
      ? [1, 2, 3, 4, 5, 6].reduce((best, i) => {
          const [lng, lat] = state.coords[i]!;
          const d = (lng - value.lng) ** 2 + (lat - value.lat) ** 2;
          return d < best.d ? { i, d } : best;
        }, { i: 1, d: Infinity }).i
      : null;

  if (failed) {
    return (
      <div className="space-y-3 rounded-xl border p-4 text-sm">
        <p className="text-muted-foreground">The map could not load. Choose the nearest town instead.</p>
        <div className="flex flex-wrap gap-2">
          {state?.towns.slice(1, 7).map((t, i) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                const [lng, lat] = state.coords[i + 1]!;
                onChange({ lat, lng });
              }}
              className="rounded-full border px-3 py-1.5 hover:bg-secondary"
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div ref={box} className="h-80 w-full overflow-hidden rounded-xl border" />
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin className="size-4 text-garnet" />
        {value
          ? `Pinned near ${state?.towns[nearest ?? 1]} (${value.lat.toFixed(4)}, ${value.lng.toFixed(4)}). Drag the pin to adjust.`
          : "Click on the map where visitors should find you."}
      </p>
    </div>
  );
}
