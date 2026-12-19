import { useState } from "react";
import land from "./land.json";
import legs from "./legs.json";
const project = ([x, y]: number[]) => [(x - 52.38) * 260, (24.75 - y) * 284];
const shapes = land.map((a) => a.map((pt) => project(pt).join(",")).join(" "));
export default function Atlas({
  db,
  nodes,
  onPick,
  discovery = false,
  numbered = false,
}: any) {
  const [focus, pick] = useState<number>();
  const stops: number[] = Array.from(new Set<number>(nodes));
  const points = stops.map((n: number) => project(db.coords[n]));
  const road = nodes
    .slice(1)
    .flatMap(
      (n: number, i: number) =>
        (legs as Record<string, number[][]>)[nodes[i] + "-" + n] || [],
    )
    .map(project);
  return (
    <div className="atlas">
      <svg viewBox="0 0 605 565" aria-label="Al Dhafra regional map" role="img">
        <rect width="605" height="565" fill="#123743" />
        {shapes.map((s, i) => (
          <polygon key={i} points={s} fill="#ebeae2" />
        ))}
        <text x="42" y="92" fontSize="15" fill="#c4dadd" letterSpacing="5">
          ARABIAN GULF
        </text>
        {!discovery && (
          <polyline
            stroke="#471d30"
            fill="none"
            strokeWidth="4"
            strokeLinejoin="round"
            points={road.map((p: number[]) => p.join(",")).join(" ")}
          />
        )}
        {stops.map((n: number, i: number) => {
          // Liwa and its farms almost touch; move them apart to fit numbers.
          const nudge =
            numbered && stops.includes(3) && stops.includes(6)
              ? n === 6
                ? -14
                : n === 3
                  ? 8
                  : 0
              : 0;
          const x = points[i][0] + nudge,
            y = points[i][1];
          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-label={db.towns[n]}
              onClick={() => {
                pick(n);
                onPick?.(n);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  pick(n);
                  onPick?.(n);
                }
              }}
            >
              <circle
                cx={x}
                cy={y}
                r={numbered ? 13 : focus === n ? 14 : 10}
                fill={focus === n ? "#123743" : "#933c37"}
                stroke="#f3f3ef"
                strokeWidth="3"
              />
              {numbered && (
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="700"
                  fill="#f3f3ef"
                >
                  {i + 1}
                </text>
              )}
              <text
                x={x + (n === 6 || x > 450 ? -17 : 17)}
                y={y + 6}
                textAnchor={n === 6 || x > 450 ? "end" : "start"}
                fontSize="20"
                fill="#123743"
                stroke="#f3f3ef"
                paintOrder="stroke"
                strokeWidth="5"
              >
                {db.towns[n]}
              </text>
            </g>
          );
        })}
      </svg>
      <div>
        {focus !== undefined ? db.towns[focus] + " · " : ""}Natural Earth · ©{" "}
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>{" "}
        contributors · OSRM{!discovery && " · Modeled route"}
      </div>
    </div>
  );
}
