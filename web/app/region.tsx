// Editorial sections for Explore: landscapes, season calendar, makers and
// ready-made journeys. Copy is illustrative; event rows carry their own status.
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarBlank,
  HouseLine,
  MapPin,
  Plant,
  Storefront,
  X,
} from "@phosphor-icons/react";
import { Picture, Rec, empty, list, money } from "./shared";

export const regions = [
  {
    id: "Coast",
    ar: "الساحل",
    line: "Fishing towns, a quiet Gulf shore and islands of oryx and pearling stories.",
  },
  {
    id: "Oasis",
    ar: "الواحة",
    line: "The Liwa crescent of palm groves, clay forts and family farms.",
  },
  {
    id: "Sands",
    ar: "الرمال",
    line: "The edge of the Empty Quarter, where Tal Moreeb rises above the dunes.",
  },
  {
    id: "Heartland",
    ar: "القلب",
    line: "Madinat Zayed, its souk and the winter festival of camels and crafts.",
  },
];

const months = "JFMAMJJASOND".split("");
const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function eventStatus(e: Rec, today: string) {
  const m = +today.slice(5, 7);
  if (e.confirmed && e.start && e.end)
    return today >= e.start && today <= e.end
      ? "On now"
      : today < e.start
        ? "Opens " + e.when.split("–")[0].trim()
        : "Next edition to be announced";
  if (e.months.includes(m)) return "In season";
  const next = [...e.months].sort(
    (a, b) => ((a - m + 12) % 12) - ((b - m + 12) % 12),
  )[0];
  return "Usually " + monthNames[next - 1];
}

// What is on now, else in season, else next: one line instead of a calendar.
export function SeasonBar({ db, open, shown, toggle }: any) {
  const events = (db.events || []).map((e: Rec) => ({
    ...e,
    status: eventStatus(e, db.today),
  }));
  const live = events.filter((e: Rec) =>
    ["On now", "In season"].includes(e.status),
  );
  const m = +db.today.slice(5, 7);
  const wait = (e: Rec) =>
    Math.min(...e.months.map((x: number) => (x - m + 12) % 12));
  const next = [...events].sort((a, b) => wait(a) - wait(b)).slice(0, 1);
  return (
    <section className="season-bar">
      <CalendarBlank size={22} />
      <p>
        {(live.length ? live : next).map((e: Rec) => (
          <span key={e.id}>
            <b>{e.status}</b>{" "}
            <button className="link" onClick={() => open(db.places[e.place])}>
              {e.name}
            </button>
          </span>
        ))}
      </p>
      <button className="link" aria-expanded={shown} onClick={toggle}>
        {shown ? "Hide the calendar" : "See the whole year"}
      </button>
    </section>
  );
}

export function Season({ db, open, go }: any) {
  const m = +db.today.slice(5, 7);
  return (
    <section className="season">
      <div className="wrap">
        <div className="row">
          <div>
            <small>A year in Al Dhafra</small>
            <h2>This season</h2>
          </div>
          <span className="ar" lang="ar">
            مواسم الظفرة
          </span>
        </div>
        <div className="calendar" role="table" aria-label="Regional calendar">
          <div className="cal-row cal-head" role="row">
            <span role="columnheader">Event</span>
            {months.map((x, i) => (
              <span
                key={i}
                role="columnheader"
                aria-label={monthNames[i]}
                className={i + 1 === m ? "now" : ""}
              >
                {x}
              </span>
            ))}
          </div>
          {(db.events || []).map((e: Rec) => {
            const status = eventStatus(e, db.today);
            return (
              <div className="cal-row" role="row" key={e.id}>
                <button
                  role="cell"
                  className="cal-name"
                  onClick={() => open(db.places[e.place])}
                >
                  <b>{e.name}</b>
                  <span>
                    {e.when} · {db.places[e.place].name}
                  </span>
                  <i
                    className={
                      status === "On now" || status === "In season"
                        ? "live"
                        : ""
                    }
                  >
                    {status}
                  </i>
                </button>
                {months.map((_, i) => (
                  <span
                    role="cell"
                    key={i}
                    aria-label={
                      e.months.includes(i + 1) ? monthNames[i] : undefined
                    }
                    className={
                      (e.months.includes(i + 1) ? "on " : "") +
                      (i + 1 === m ? "now" : "")
                    }
                  />
                ))}
              </div>
            );
          })}
        </div>
        <div className="season-foot">
          <p>
            <CalendarBlank size={20} /> Rows marked “Usually” follow the
            customary season. Confirm dates with organisers before travelling.
          </p>
          <button className="link" onClick={() => go("Supply")}>
            Between festivals, local producers sell year-round through Supply
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  );
}

const stories: Record<string, string> = {
  palm: "A family grove in the Liwa crescent. Khalas through winter, soft rutab when the summer harvest comes in.",
  kitchen:
    "Home-style machboos, coffee and khubz from a family kitchen on the Mirfa coast road.",
  bees: "Sidr honey from hives set among the oasis farms, harvested in small batches.",
  weave:
    "Women weavers keeping Sadu patterns alive on cushion covers and small rugs.",
};
const kindIcon: Record<string, any> = {
  Farm: Plant,
  Family: HouseLine,
  Grocer: Storefront,
};

export function Makers({ db, go }: any) {
  const makers = db.vendors.filter((v: Rec) => stories[v.id]);
  return (
    <section className="makers wrap">
      <div className="row">
        <div>
          <small>Meet the makers</small>
          <h2>Who your basket supports</h2>
        </div>
        <button className="link" onClick={() => go("Market")}>
          Visit the market
        </button>
      </div>
      <div className="maker-grid">
        {makers.map((v: Rec) => {
          const first = Object.keys(v.prices)[0],
            p = db.products[first],
            Icon = kindIcon[v.kind] || Storefront;
          return (
            <article key={v.id}>
              <div className="image">
                <Picture id={p.pic} label={p.name} ar={p.ar} />
              </div>
              <span className="badge">
                <Icon size={16} />
                {v.kind === "Family" ? "Family business" : v.kind}
              </span>
              <h3>{v.name}</h3>
              <small>{db.towns[v.town]}</small>
              <p>{stories[v.id]}</p>
              <p className="goods">
                {Object.keys(v.prices)
                  .map((k) => db.products[k].name)
                  .join(" · ")}
              </p>
            </article>
          );
        })}
      </div>
      <p className="hint">
        Illustrative producer profiles. They describe no real business.
      </p>
      <p className="portal-links">
        <span>
          Run a local business?{" "}
          <button className="link" onClick={() => go("Business")}>
            Open the business portal
          </button>
        </span>
        <span>
          Buying for a hotel or camp?{" "}
          <button className="link" onClick={() => go("Supply")}>
            Open the supply desk
          </button>
        </span>
      </p>
    </section>
  );
}

export const journeys = [
  {
    id: "liwa",
    pic: "forts" as number | string,
    title: "A day in the Liwa crescent",
    ar: "يوم في ليوا",
    line: "Forts, a palm grove and a box of Khalas for the drive home.",
    trip: {
      origin: 2,
      end: 3,
      days: 1,
      people: 2,
      stops: ["forts", "farm"],
      lines: [
        { item: "dates", qty: 1 },
        { item: "water", qty: 1 },
      ],
    },
  },
  {
    id: "dunes",
    pic: 0 as number | string,
    title: "Coast to dunes",
    ar: "من الساحل إلى الرمال",
    line: "Three days from the Mirfa shore to a night beneath Tal Moreeb.",
    trip: {
      origin: 0,
      end: 5,
      days: 3,
      people: 4,
      stops: ["coast", "fort", "dunes", "night"],
      lines: [
        { item: "water", qty: 4 },
        { item: "tent", qty: 1 },
        { item: "meal", qty: 4 },
        { item: "bread", qty: 2 },
      ],
    },
  },
  {
    id: "festival",
    pic: "festival" as number | string,
    title: "Festival weekend",
    ar: "عطلة المهرجان",
    line: "Two days in Madinat Zayed for camels, coffee, honey and Sadu.",
    trip: {
      origin: 0,
      end: 2,
      days: 2,
      people: 3,
      stops: ["festival", "table"],
      lines: [
        { item: "dates", qty: 2 },
        { item: "honey", qty: 1 },
        { item: "sadu", qty: 1 },
        { item: "coffee", qty: 1 },
      ],
    },
  },
];

export function Journeys({ db, patch, go, notify, defaults, setReading }: any) {
  return (
    <section className="journeys">
      <div className="wrap">
        <div className="row">
          <div>
            <small>Ready-made journeys</small>
            <h2>Start from a route</h2>
          </div>
        </div>
        <div className="journey-grid">
          {journeys.map((j) => {
            const nodes = [
              j.trip.origin,
              ...j.trip.stops.map((k) => db.places[k].town),
              j.trip.end,
            ].filter((n, i, a) => i === 0 || n !== a[i - 1]);
            return (
              <article key={j.id}>
                <div className="journey-visual">
                  <Picture id={j.pic} label={j.title} />
                </div>
                <small>
                  {j.trip.days} {j.trip.days > 1 ? "days" : "day"} ·{" "}
                  {j.trip.stops.length} stops
                </small>
                <h3>{j.title}</h3>
                <span className="ar" lang="ar">
                  {j.ar}
                </span>
                <p>{j.line}</p>
                <p className="goods">
                  {Array.from(new Set(nodes))
                    .map((n) => db.towns[n])
                    .join(" → ")}
                </p>
                <button
                  className="btn ice"
                  onClick={() => {
                    setReading(null);
                    patch({ ...empty, ...defaults, ...j.trip });
                    notify("Route loaded. Change anything you like.");
                    go("Journey/check");
                  }}
                >
                  Plan this journey <ArrowRight />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// Google's map loads only when asked for: it is an outside service.
function PlaceMap({ place }: { place: Rec }) {
  const [on, show] = useState(false);
  const q = encodeURIComponent(place.map.query);
  return (
    <div className="place-map">
      {on ? (
        <iframe
          title={"Google map of " + place.map.query}
          src={`https://www.google.com/maps?q=${q}&z=${place.map.exact ? 11 : 10}&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <button className="btn ice" onClick={() => show(true)}>
          <MapPin size={20} /> Show on Google Maps
        </button>
      )}
      {!place.map.exact && (
        <p className="hint">
          Shows the area around {place.map.query.split(",")[0]}, not an exact
          address.
        </p>
      )}
    </div>
  );
}

export function PlaceSheet({ db, place, close, add, has, open }: any) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  const all = list(db.places);
  const pairs = all.filter(
    (x) => x.region === place.region && x.id !== place.id,
  );
  const makers = db.vendors.filter(
    (v: Rec) =>
      v.kind !== "Chain" &&
      (v.town === place.town || (place.town === 3 && v.town === 6)),
  );
  const happening = (db.events || []).filter((e: Rec) => e.place === place.id);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="sheet-image">
        <Picture id={place.pic} label={place.name} ar={place.ar} />
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <div className="sheet-body">
        <small>
          {place.kind} / {place.region} / {db.towns[place.town]}
        </small>
        <h2 id="sheet-title">{place.name}</h2>
        <span className="ar" lang="ar">
          {place.ar}
        </span>
        <em>{place.subtitle}</em>
        <p>{place.description}</p>
        <dl className="sheet-facts">
          <div>
            <dt>Time needed</dt>
            <dd>
              {place.minutes >= 120
                ? place.minutes / 60 + " hours"
                : place.minutes + " min"}
            </dd>
          </div>
          <div>
            <dt>Entry</dt>
            <dd>
              {place.price ? money(place.price) + " per guest" : "Free · demo"}
            </dd>
          </div>
          <div>
            <dt>Best time</dt>
            <dd>{place.best}</dd>
          </div>
          <div>
            <dt>Access</dt>
            <dd>
              {place.accessible ? "Step-free route" : "Uneven ground or sand"}
            </dd>
          </div>
        </dl>
        <p className="tip">{place.tip}</p>
        {place.map && <PlaceMap place={place} />}
        {happening.map((e: Rec) => (
          <div className="sheet-event" key={e.id}>
            <CalendarBlank size={20} />
            <div>
              <b>{e.name}</b> · {eventStatus(e, db.today)}
              <br />
              {e.detail}
            </div>
          </div>
        ))}
        {makers.length > 0 && (
          <>
            <h4>Local makers nearby</h4>
            <p className="goods">
              {makers
                .map((v: Rec) => v.name + " · " + db.towns[v.town])
                .join("   /   ")}
            </p>
          </>
        )}
        {pairs.length > 0 && (
          <>
            <h4>Pairs well with</h4>
            <div className="choices">
              {pairs.map((x) => (
                <button key={x.id} onClick={() => open(x)}>
                  {x.name}
                </button>
              ))}
            </div>
          </>
        )}
        <button className="btn wide" onClick={() => add(place.id)}>
          {has ? "Remove from journey" : "Add to journey"}
        </button>
        <p className="hint">
          Illustrative imagery and demo visit details. Confirm opening hours and
          access locally.
        </p>
      </div>
    </dialog>
  );
}
