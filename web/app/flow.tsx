// The guided journey: step names, progress rail, example tips, the trip bar
// shown on other pages, and the collection page after checkout.
import { useEffect, useState } from "react";
import { ArrowRight, Check, MapPin, X } from "@phosphor-icons/react";
import { Rec, Trip, money, Price } from "./shared";
import { Itinerary, TripLinks, pickupTime } from "./itinerary";

// One list, used by the front page and the Journey rail, so names never drift.
export const flow = [
  ["describe", "Describe", "Say where you’re going and what you need"],
  ["check", "Check", "See what we understood and fix anything"],
  ["compare", "Compare", "Pick from full plans, side by side"],
  ["collect", "Collect", "Pick up your order along your route"],
] as const;

export const started = (t: Trip) => !!(t.lines.length || t.stops.length);
const count = (n: number, one: string) => n + " " + one + (n === 1 ? "" : "s");
export const summary = (t: Trip) =>
  [
    t.stops.length && count(t.stops.length, "stop"),
    t.lines.length && count(t.lines.length, "item"),
  ]
    .filter(Boolean)
    .join(" · ");
export const clock = (m: number) =>
  "Day " +
  (Math.floor(m / 1440) + 1) +
  ", " +
  String(8 + Math.floor((m % 1440) / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");

export function Rail({ view, t, placed, go }: any) {
  const at = flow.findIndex(([id]) => id === view);
  const open: Record<string, boolean> = {
    describe: true,
    check: view !== "collect" || started(t),
    compare: started(t),
    collect: !!placed,
  };
  return (
    <ol className="steps" aria-label="Your progress">
      {flow.map(([id, label], i) => (
        <li key={id}>
          <button
            className={i < at ? "done" : ""}
            aria-current={i === at ? "step" : undefined}
            disabled={i !== at && !open[id]}
            onClick={() => go("Journey/" + id)}
          >
            <span>{i < at ? <Check size={14} weight="bold" /> : i + 1}</span>
            {label}
          </button>
        </li>
      ))}
    </ol>
  );
}

export function TripBar({ t, go }: any) {
  return (
    <div className="tripbar" role="status">
      <span>
        <b>Your trip</b> {summary(t)}
      </span>
      <button className="btn ice" onClick={() => go("Journey/check")}>
        Continue <ArrowRight />
      </button>
    </div>
  );
}

const tips = [
  [
    "plan-options",
    "Each card is a complete plan",
    "Every plan covers the same stops and items. What changes is who supplies them, what it costs and how far you drive.",
  ],
  [
    "plan-total",
    "Price and local spending, together",
    "This bar follows the plan you pick: the total, and how much of it goes to local businesses.",
  ],
  [
    "plan-route",
    "Your route and pickup",
    "RIHLA picks a collection town that fits your drive, and shows when you would arrive.",
  ],
  [
    "plan-basket",
    "Who supplies what",
    "Each item lists its supplier and where you collect it. Happy with it? Check out from here.",
  ],
] as const;

export function Tips({ close, own }: any) {
  const [i, move] = useState(0);
  const [id, title, text] = tips[i];
  const last = i === tips.length - 1;
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    // A data attribute survives React class updates on the same element.
    el.dataset.spot = "";
    // On wide screens the first tip sits beside the heading, so no scroll.
    if (i || innerWidth <= 850)
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    return () => {
      delete el.dataset.spot;
    };
  }, [id]);
  return (
    <aside
      className={"tips" + (i ? "" : " first")}
      aria-label="Example tips"
      aria-live="polite"
    >
      <div className="row">
        <small>
          Tip {i + 1} of {tips.length}
        </small>
        <button aria-label="Close tips" onClick={close}>
          <X />
        </button>
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="actions">
        <button className="btn" onClick={last ? own : () => move(i + 1)}>
          {last ? "Start my own trip" : "Next tip"}
        </button>
        <button className="link" onClick={close}>
          {last ? "Keep looking" : "Skip tips"}
        </button>
      </div>
    </aside>
  );
}

export function Collect({ db, go, placed, notify }: any) {
  const order = db.orders.find((o: Rec) => o.id === placed);
  if (!order)
    return (
      <div className="flow-narrow">
        <p>There’s no order to collect yet.</p>
        <button className="btn" onClick={() => go("Journey/describe")}>
          Plan a trip
        </button>
      </div>
    );
  const { plan: p, trip: t } = order;
  const points = Array.from(
    new Set<number>(p.items.map((i: Rec) => i.pickup)),
  ).sort((a, b) => p.route.nodes.indexOf(a) - p.route.nodes.indexOf(b));
  const local: Record<string, Rec> = {};
  for (const i of p.items.filter((i: Rec) => i.local)) {
    local[i.vendor] ||= { name: i.name, town: i.town, n: 0 };
    local[i.vendor].n += i.qty * i.price;
  }
  return (
    <div className="columns collect">
      <div>
        <h2>{points.length ? "Where to collect" : "Your visits are booked"}</h2>
        {points.map((n) => {
          const at =
            pickupTime(p, n) ||
            clock(p.route.times[p.route.nodes.indexOf(n)] ?? 0);
          return (
            <article className="pickup" key={n}>
              <MapPin size={26} />
              <div>
                <h3>{db.towns[n]}</h3>
                <p>You should arrive around {at}</p>
                <ul>
                  {p.items
                    .filter((i: Rec) => i.pickup === n)
                    .map((i: Rec) => (
                      <li key={i.item + i.vendor}>
                        {i.qty} × {db.products[i.item].name}{" "}
                        <span>from {i.name}</span>
                      </li>
                    ))}
                </ul>
              </div>
            </article>
          );
        })}
        <p className="hint">
          Demo order {order.id.slice(0, 7)} · No payment was taken
        </p>
        <h2 className="after">Your itinerary</h2>
        <TripLinks db={db} p={p} t={t} notify={notify} />
        <Itinerary db={db} p={p} />
      </div>
      <div>
        <h2>Who you supported</h2>
        {Object.keys(local).length ? (
          <>
            <p>
              {money(p.local)} of your {money(p.total)} goes to local
              businesses.
            </p>
            {Object.entries(local).map(([id, v]) => (
              <Price
                key={id}
                label={v.name + ", " + db.towns[v.town]}
                n={v.n}
              />
            ))}
          </>
        ) : (
          <p>
            {p.items.length
              ? "This plan used the regional chain only, so nothing was spent with local businesses."
              : "This trip had no shopping, so there is no local supplier spending to show."}
          </p>
        )}
        <div className="total">
          <Price label="Total" n={p.total} />
        </div>
        <div className="actions">
          <button className="btn" onClick={() => go("Profile")}>
            Track this order
          </button>
          <button className="link" onClick={() => go("Journey/describe")}>
            Plan another trip
          </button>
        </div>
      </div>
    </div>
  );
}
