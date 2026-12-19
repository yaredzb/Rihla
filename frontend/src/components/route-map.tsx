"use client";

import { useMemo } from "react";
import land from "@/data/land.json";
import legs from "@/data/legs.json";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";

const project = ([x, y]: number[]) => [(x! - 52.38) * 260, (24.75 - y!) * 284] as const;
const shapes = (land as number[][][]).map((a) => a.map((pt) => project(pt).join(",")).join(" "));

export type MapMarker = { town: number; label: string; n?: number; tone?: "stop" | "pickup" | "candidate" | "start" };

/**
 * Regional map of Al Dhafra. Draws the road route between `nodes` (town
 * indices) and numbered markers in route order. Town-level only: not for
 * navigation.
 */
export function RouteMap({
  nodes = [],
  markers = [],
  className,
  highlight,
}: {
  nodes?: number[];
  markers?: MapMarker[];
  className?: string;
  highlight?: number;
}) {
  const { state } = useData();
  const coords = state?.coords;

  const road = useMemo(() => {
    if (!coords || nodes.length < 2) return "";
    return nodes
      .slice(1)
      .flatMap((n, i) => (legs as Record<string, number[][]>)[`${nodes[i]}-${n}`] ?? [coords[nodes[i]!]!, coords[n]!])
      .map((p) => project(p).join(","))
      .join(" ");
  }, [coords, nodes]);

  if (!coords || !state) return <div className={cn("aspect-[605/565] animate-pulse rounded-xl bg-muted", className)} />;

  // Group markers by town so several stops in one town share a pin.
  const byTown = new Map<number, MapMarker[]>();
  markers.forEach((m) => byTown.set(m.town, [...(byTown.get(m.town) ?? []), m]));
  const routeOrder = nodes.filter((n, i) => nodes.indexOf(n) === i);

  return (
    <div className={cn("relative overflow-hidden rounded-xl border bg-[oklch(0.93_0.025_220)]", className)}>
      <svg viewBox="0 30 605 520" role="img" aria-label="Map of the Al Dhafra region with your route" className="block h-full w-full">
        {shapes.map((s, i) => (
          <polygon key={i} points={s} fill="oklch(0.965 0.018 85)" stroke="oklch(0.88 0.02 85)" strokeWidth="1" />
        ))}
        <text x="40" y="92" fontSize="13" fill="oklch(0.6 0.04 220)" letterSpacing="5">
          ARABIAN GULF
        </text>
        {road && (
          <>
            <polyline points={road} fill="none" stroke="white" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
            <polyline
              points={road}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="3.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        )}
        {state.towns.map((name, t) => {
          if (t === 7) return null; // comparison market sits on top of Abu Dhabi
          const [x, y] = project(coords[t]!);
          const here = byTown.get(t);
          const inRoute = routeOrder.indexOf(t);
          const tone = here?.[0]?.tone ?? (inRoute >= 0 ? "start" : undefined);
          const active = highlight === t;
          return (
            <g key={t}>
              {here || inRoute >= 0 ? (
                <>
                  {active && <circle cx={x} cy={y} r={20} fill="var(--primary)" opacity={0.15} />}
                  <circle
                    cx={x}
                    cy={y}
                    r={12}
                    fill={tone === "candidate" ? "white" : tone === "pickup" ? "var(--sand)" : "var(--primary)"}
                    stroke={tone === "candidate" ? "var(--primary)" : "white"}
                    strokeWidth={2.5}
                    strokeDasharray={tone === "candidate" ? "3 2" : undefined}
                  />
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={tone === "candidate" ? "var(--primary)" : tone === "pickup" ? "oklch(0.3 0.06 60)" : "white"}
                  >
                    {inRoute >= 0 ? inRoute + 1 : (here!.find((m) => m.n)?.n ?? (here![0]!.tone === "candidate" ? "?" : here!.length))}
                  </text>
                </>
              ) : (
                <circle cx={x} cy={y} r={3.5} fill="oklch(0.6 0.02 255)" />
              )}
              <text
                x={t === 6 ? x - 16 : x + 16}
                y={t === 6 ? y + 14 : y + 4}
                textAnchor={t === 6 ? "end" : "start"}
                fontSize="12"
                fontWeight={here || inRoute >= 0 ? 600 : 400}
                fill={here || inRoute >= 0 ? "oklch(0.25 0.025 255)" : "oklch(0.5 0.02 255)"}
                paintOrder="stroke"
                stroke="oklch(0.965 0.018 85)"
                strokeWidth="3"
              >
                {name}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="absolute bottom-1.5 left-2 text-[10px] text-muted-foreground">
        Town-level route · © OpenStreetMap contributors (OSRM)
      </p>
    </div>
  );
}
