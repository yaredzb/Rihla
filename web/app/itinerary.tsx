// Day-by-day itinerary, the Google Maps hand-off and the share link.
import {
  Bed,
  Car,
  Coffee,
  MapPin,
  Package,
  ShareNetwork,
  ArrowSquareOut,
} from "@phosphor-icons/react";
import { Rec, Trip, empty } from "./shared";

export const duration = (m: number) =>
  [m >= 60 && Math.floor(m / 60) + " h", (m % 60 || !m) && (m % 60) + " min"]
    .filter(Boolean)
    .join(" ");
const hour = (m: number) =>
  String(8 + Math.floor(m / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");
// Driving time alone; older orders only have the combined figure.
export const driving = (p: Rec) => p.schedule?.driving ?? p.route.minutes;
export const pickupTime = (p: Rec, town: number) => {
  for (const [i, d] of (p.schedule?.days || []).entries())
    for (const s of d.stops)
      if (s.kind === "pickup" && s.town === town)
        return "Day " + (i + 1) + ", " + hour(s.at);
  return "";
};

const join = (names: string[]) =>
  names.length < 2
    ? names.join("")
    : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];

const idea = (db: Rec, i: Rec) =>
  db.places[i.place].name +
  " · " +
  duration(db.places[i.place].minutes) +
  (i.drive ? ", " + duration(i.drive) + " away" : "");

export function Itinerary({ db, p, add }: any) {
  if (!p.schedule) return null;
  // The same numbers appear on the map.
  const order: number[] = Array.from(new Set<number>(p.route.nodes));
  const days: Rec[] = p.schedule.days;
  return (
    <div className="itinerary">
      {days.map((d, i) => (
        <section key={i} aria-label={"Day " + (i + 1)}>
          <h3>Day {i + 1}</h3>
          <ol>
            {d.stops.map((s: Rec, j: number) => {
              const goods = p.items.filter((x: Rec) => x.pickup === s.town);
              const place = s.place && db.places[s.place];
              if (s.kind === "free") {
                const end = s.at + s.minutes;
                const lunch = s.at < 270 && end > 300;
                return (
                  <li key={j} className="free">
                    <div className="leg">
                      <time>{hour(s.at)}</time>
                      <Coffee size={22} />
                      <div>
                        <b>{lunch ? "Lunch and free time" : "Free time"}</b>
                        <span>
                          Until {hour(end)} around {db.towns[s.town]}
                        </span>
                        {add && s.ideas.length > 0 && (
                          <div className="choices">
                            {s.ideas.map((i: Rec) => (
                              <button
                                key={i.place}
                                onClick={() => add(i.place)}
                              >
                                + {idea(db, i)}
                              </button>
                            ))}
                          </div>
                        )}
                        {!add && s.ideas.length > 0 && (
                          <span>
                            Nearby:{" "}
                            {s.ideas.map((i: Rec) => idea(db, i)).join(" or ")}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              }
              return (
                <li key={j} className={s.kind}>
                  {s.drive > 0 && (
                    <p className="drive">
                      <Car size={17} /> {duration(s.drive)} drive
                    </p>
                  )}
                  <div className="leg">
                    <time>{hour(s.at)}</time>
                    <span className="pin">{order.indexOf(s.town) + 1}</span>
                    <div>
                      {s.kind === "start" && <b>Leave {db.towns[s.town]}</b>}
                      {s.kind === "arrive" && (
                        <b>Arrive in {db.towns[s.town]}</b>
                      )}
                      {s.kind === "visit" && (
                        <>
                          <b>{place.name}</b>
                          <span>
                            {db.towns[s.town]} · {duration(s.minutes)}
                          </span>
                        </>
                      )}
                      {s.kind === "pickup" && (
                        <>
                          <b>
                            <Package size={18} /> Collect your order in{" "}
                            {db.towns[s.town]}
                          </b>
                          <span>
                            {join(
                              Array.from(
                                new Set<string>(
                                  goods.map(
                                    (x: Rec) => db.products[x.item].name,
                                  ),
                                ),
                              ),
                            )}{" "}
                            from{" "}
                            {join(
                              Array.from(
                                new Set<string>(goods.map((x: Rec) => x.name)),
                              ),
                            )}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          {i < days.length - 1 && (
            <p className="night">
              <Bed size={17} /> Overnight around {db.towns[d.town]}
            </p>
          )}
        </section>
      ))}
      <p className="hint">
        Modeled times · Suggestions are optional · Places to stay and the drive
        home aren’t included.
      </p>
    </div>
  );
}

// Google's documented link format. It needs no key and opens the phone app.
export function directions(db: Rec, p: Rec) {
  const at = (n: number) => db.coords[n][1] + "," + db.coords[n][0];
  const nodes: number[] = p.route.nodes;
  const q = new URLSearchParams({
    api: "1",
    origin: at(nodes[0]),
    destination: at(nodes[nodes.length - 1]),
    travelmode: "driving",
  });
  if (nodes.length > 2)
    q.set("waypoints", nodes.slice(1, -1).map(at).join("|"));
  return "https://www.google.com/maps/dir/?" + q;
}

export function TripLinks({ db, p, t, notify }: any) {
  async function share() {
    const url = location.origin + location.pathname + "#Trip/" + encodeTrip(t);
    const text = "My trip to " + db.towns[t.end] + ", planned with RIHLA";
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches)
        await navigator.share({ title: "RIHLA trip", text, url });
      else {
        await navigator.clipboard.writeText(url);
        notify("Link copied. Anyone who opens it sees this trip.");
      }
    } catch (e: any) {
      // Closing the phone's share sheet is not an error.
      if (e?.name !== "AbortError") window.prompt("Copy this link", url);
    }
  }
  return (
    <div className="trip-links">
      {p.route.nodes.length > 1 && (
        <a
          className="btn ice"
          href={directions(db, p)}
          target="_blank"
          rel="noreferrer"
        >
          <MapPin size={20} /> Open in Google Maps <ArrowSquareOut size={16} />
        </a>
      )}
      <button className="btn ice" onClick={share}>
        <ShareNetwork size={20} /> Share this trip
      </button>
    </div>
  );
}

// The whole trip travels in the link after "#", so nothing is stored on the
// server. Receipt prices are private and stay out of it.
export function encodeTrip(t: Trip) {
  const data = [
    [t.origin, t.end, t.days, t.people, t.budget],
    t.weights,
    t.stops,
    t.lines.map((l) => [l.item, l.qty, l.vendor || ""]),
    [+t.accessible, +t.split, +t.localOnly],
    t.caps,
  ];
  return btoa(JSON.stringify(data))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Links can be edited by anyone, so every value is checked against the catalogue.
export function decodeTrip(code: string, db: Rec): Trip | null {
  try {
    const [n, weights, stops, lines, flags, caps] = JSON.parse(
      atob(code.replace(/-/g, "+").replace(/_/g, "/")),
    );
    const int = (v: any, lo: number, hi: number) => {
      if (!Number.isInteger(v) || v < lo || v > hi) throw Error("range");
      return v;
    };
    const w = weights.map((x: any) => int(x, 0, 100));
    if (w.length !== 3 || w[0] + w[1] + w[2] !== 100) throw Error("weights");
    const trip: Trip = {
      ...empty,
      origin: int(n[0], 0, 4),
      end: int(n[1], 1, 5),
      days: int(n[2], 1, 14),
      people: int(n[3], 1, 60),
      budget: int(n[4], 0, 100000000),
      weights: w,
      stops: Array.from(new Set<string>(stops)).filter((k) =>
        Object.hasOwn(db.places, k),
      ),
      lines: [],
      accessible: !!flags[0],
      split: !!flags[1],
      localOnly: !!flags[2],
      caps: {},
    };
    for (const [item, qty, vendor] of lines) {
      if (!Object.hasOwn(db.products, item)) continue;
      if (trip.lines.some((l) => l.item === item)) continue;
      const known = db.vendors.some(
        (v: Rec) => v.id === vendor && v.prices[item],
      );
      trip.lines.push({
        item,
        qty: int(qty, 1, 500),
        receipt: null,
        vendor: known ? vendor : "",
      });
    }
    for (const k of db.categories)
      if (caps[k] != null) trip.caps[k] = int(caps[k], 0, 100000000);
    return trip.lines.length || trip.stops.length ? trip : null;
  } catch {
    return null;
  }
}
