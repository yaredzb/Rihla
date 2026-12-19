import { photos } from "./photos";
export type Rec = Record<string, any>;
export type Line = {
  item: string;
  qty: number;
  receipt?: number | null;
  vendor?: string;
};
export type Trip = {
  origin: number;
  end: number;
  days: number;
  people: number;
  lines: Line[];
  stops: string[];
  budget: number;
  caps: Record<string, number>;
  weights: number[];
  accessible: boolean;
  split: boolean;
  delivery: boolean;
  localOnly: boolean;
};
export const empty: Trip = {
  origin: 0,
  end: 3,
  days: 1,
  people: 2,
  lines: [],
  stops: [],
  budget: 0,
  caps: {},
  weights: [40, 30, 30],
  accessible: false,
  split: false,
  delivery: false,
  localOnly: false,
};
export const money = (n: number) =>
  "AED " +
  (n / 100).toLocaleString("en-US", {
    minimumFractionDigits: n % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
export const dir =
  process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "";
export async function api(path: string, data?: any) {
  const r = await fetch(
    dir + "/api/" + path,
    data === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );
  const value = await r.json();
  if (!r.ok)
    throw Error(
      typeof value.detail === "string"
        ? value.detail
        : "Check your quantities, budget and trip details.",
    );
  return value;
}
export function Picture({
  id,
  label = "",
  ar = "",
}: {
  id: number | string | null;
  label?: string;
  ar?: string;
}) {
  if (typeof id === "string" && photos[id]) {
    const c = photos[id];
    return (
      <div
        className="photo file"
        role="img"
        aria-label={label}
        style={{
          backgroundImage: `url(/photos/${id}.jpg)`,
          backgroundPosition: c.focus || "center",
        }}
      >
        <a
          className="credit"
          href={c.url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          title={`${c.title}${c.note ? " (" + c.note + ")" : ""} · ${c.author} · ${c.license} · cropped`}
        >
          Photo: {c.author} · {c.license}
        </a>
      </div>
    );
  }
  // Places and products without original photography get a typographic plate.
  if (id == null || typeof id === "string")
    return (
      <div className="photo plate" role="img" aria-label={label}>
        <span lang="ar" dir="rtl">
          {ar}
        </span>
      </div>
    );
  return (
    <div
      className={"photo " + (id === -1 ? "ocean" : id === -2 ? "oasis" : "")}
      role="img"
      aria-label={label}
      style={
        typeof id !== "number" || id < 0
          ? {}
          : {
              backgroundPosition:
                ((id % 4) * 100) / 3 + "% " + Math.floor(id / 4) * 50 + "%",
            }
      }
    />
  );
}
export function Heading({ over, title, children }: any) {
  return (
    <div className="heading">
      <small>{over}</small>
      <h1>{title}</h1>
      {children}
    </div>
  );
}
export const list = (obj: Rec): Rec[] => Object.values(obj);
export function Price({ label, n }: any) {
  return (
    <div className="row">
      <span>{label}</span>
      <span>{money(n)}</span>
    </div>
  );
}
export function sample(): Trip {
  return {
    ...empty,
    days: 3,
    people: 5,
    stops: ["farm", "fort", "forts", "dunes"],
    budget: 150000,
    lines: [
      { item: "dates", qty: 2 },
      { item: "tent", qty: 1 },
      { item: "water", qty: 3 },
      { item: "meal", qty: 5 },
    ],
  };
}
