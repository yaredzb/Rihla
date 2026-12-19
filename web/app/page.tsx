"use client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Bag,
  CaretDown,
  UserCircle,
  List,
  X,
} from "@phosphor-icons/react";
import { api, empty, sample, Trip, Rec, Line } from "./shared";
import { Explore } from "./explore";
import Planner from "./planner";
import { Legal } from "./portals";
import Profile from "./profile";
import { Checkout } from "./checkout";
import { Business } from "./business";
import { Supply } from "./supply";
import { Market } from "./market";
import { TripBar, started } from "./flow";
import { decodeTrip } from "./itinerary";
const tabs = ["Explore", "Market", "Journey", "Profile"];
const roles = ["Visitor", "Business", "Supply"];
// Menu label and address part. The first entry is the portal's home.
const portals: Record<string, string[][]> = {
  Business: [
    ["Orders", ""],
    ["Catalogue", "catalogue"],
    ["Sales", "sales"],
  ],
  Supply: [
    ["New order", ""],
    ["Repeat orders", "repeat"],
    ["Deliveries", "deliveries"],
    ["Local impact", "impact"],
  ],
};
export default function Home() {
  const [db, setDb] = useState<Rec>(),
    [tab, setTab] = useState("Explore"),
    [step, setStep] = useState(""),
    [menu, setMenu] = useState(false);
  const [trip, setTrip] = useState<Trip>(empty),
    [supply, setSupply] = useState<Trip>({ ...empty, delivery: true });
  const [name, setName] = useState("");
  const [defaults, setDefaults] = useState<Partial<Trip>>({});
  const [saved, save] = useState<string[]>([]),
    [note, msg] = useState(""),
    [ready, start] = useState(false);
  const [hold, setHold] = useState<Rec | null>(null),
    [placed, setPlaced] = useState(""), // the visitor's latest order id
    [reading, setReading] = useState<Rec | null>(null), // how text was read
    // While the example is open this keeps the visitor's own draft safe.
    [example, setExample] = useState<Trip | null>(null),
    [shared, setShared] = useState(false); // the example is someone's link
  const timer = useRef<any>(null);
  function notify(s: string) {
    msg(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => msg(""), 4200);
  }
  async function refresh() {
    try {
      setDb(await api("state"));
    } catch {
      notify("Service unavailable. Check the local API and retry.");
    }
  }
  function go(next: string) {
    const [page, part = ""] = next.split("/");
    setTab(page);
    setStep(part);
    setMenu(false);
    location.hash = next;
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const hash = () => {
      const [key, part = ""] = location.hash.slice(1).split("/");
      setStep(part);
      setTab(
        [...tabs, ...roles, "Privacy", "Terms", "Trip"].includes(key)
          ? key
          : "Explore",
      );
      setMenu(false);
    };
    hash();
    window.addEventListener("hashchange", hash);
    const d = JSON.parse(localStorage.getItem("rihla-v1") || "{}");
    if (d.trip) setTrip(d.trip);
    if (d.supply) setSupply(d.supply);
    if (d.saved) save(d.saved);
    if (d.hold) setHold(d.hold);
    if (d.placed) setPlaced(d.placed);
    if (d.example) setExample(d.example);
    if (d.shared) setShared(true);
    if (d.name) setName(d.name);
    if (d.defaults) setDefaults(d.defaults);
    start(true);
    refresh();
    const interval = setInterval(refresh, 15000);
    return () => {
      clearInterval(interval);
      window.removeEventListener("hashchange", hash);
    };
  }, []);
  useEffect(() => {
    if (ready)
      localStorage.setItem(
        "rihla-v1",
        JSON.stringify({
          trip,
          supply,
          saved,
          hold,
          name,
          defaults,
          placed,
          example,
          shared,
        }),
      );
  }, [
    trip,
    supply,
    saved,
    ready,
    hold,
    name,
    defaults,
    placed,
    example,
    shared,
  ]);
  // Leaving the planner closes the example and brings the visitor's draft back.
  useEffect(() => {
    if (example && !["Journey", "Trip"].includes(tab)) endExample();
  }, [tab, example]);
  // A shared link opens beside the visitor's own draft, never over it.
  const loaded = !!db;
  useEffect(() => {
    if (tab !== "Trip" || !db || !ready) return;
    const found = decodeTrip(step, db);
    if (!found) {
      notify("This trip link isn’t complete. Ask for a new one.");
      go("Explore");
      return;
    }
    setExample(example || trip);
    setShared(true);
    setTrip(found);
    // Replace the link so Back does not reload it.
    history.replaceState(null, "", "#Journey/compare");
    setTab("Journey");
    setStep("compare");
  }, [tab, step, loaded, ready]);
  function keepShared() {
    setExample(null);
    setShared(false);
    notify("This is now your trip.");
  }
  function startExample() {
    setExample(example || trip);
    setShared(false);
    setTrip(sample());
    go("Journey/compare");
  }
  function endExample() {
    if (example) setTrip(example);
    setExample(null);
    setShared(false);
  }
  function confirmed(id: string) {
    setPlaced(id);
    setReading(null);
    if (example) endExample();
    else setTrip({ ...empty, ...defaults });
    go("Journey/collect");
  }
  async function act(endpoint: string, d: any, fn?: (r: any) => void) {
    try {
      const result = await api(endpoint, d);
      await refresh();
      fn?.(result);
    } catch (e: any) {
      notify(e.message);
      await refresh();
    }
  }
  const commercial = tab === "Supply",
    t = commercial ? supply : trip;
  const set = commercial ? setSupply : setTrip;
  function patch(x: Partial<Trip>) {
    set((old) => ({ ...old, ...x }));
  }
  function line(item: string, qty: number, more: Partial<Line> = {}) {
    const rest = t.lines.filter((x) => x.item !== item);
    const previous = t.lines.find((x) => x.item === item);
    patch({
      lines: qty
        ? [
            ...rest,
            {
              ...previous,
              item,
              qty,
              receipt: previous?.qty === qty ? previous.receipt : null,
              ...more,
            },
          ]
        : rest,
    });
  }
  const ctx = {
    name,
    setName,
    defaults,
    setDefaults,
    db,
    t,
    patch,
    line,
    notify,
    go,
    act,
    refresh,
    saved,
    save,
    setHold,
    hold,
    step,
    placed,
    confirmed,
    reading,
    setReading,
    example,
    shared,
    keepShared,
    startExample,
    endExample,
  };
  const role = roles.includes(tab) ? tab : "Visitor",
    hero = tab === "Explore";
  if (!db)
    return (
      <main className="loading">
        <div className="brand">RIHLA</div>
        <p>{note || "Opening Al Dhafra…"}</p>
        <button onClick={refresh}>Retry</button>
      </main>
    );
  return (
    <>
      <header className={hero ? "overlay" : ""}>
        <button className="brand" onClick={() => go("Explore")}>
          RIHLA
        </button>
        <nav>
          {(portals[role] || tabs.map((x) => [x, ""])).map(([label, part]) => {
            const to = portals[role] ? role + (part && "/" + part) : label;
            const open = portals[role]
              ? part === (portals[role].some((x) => x[1] === step) ? step : "")
              : label === tab;
            return (
              <button
                aria-current={open ? "page" : undefined}
                key={label}
                onClick={() => go(to)}
              >
                {label}
              </button>
            );
          })}
        </nav>
        <div className="tools">
          <button
            className="role"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <UserCircle />
            <span>{role}</span>
            <CaretDown size={15} />
          </button>
          {role === "Visitor" && (
            <button
              aria-label="Shopping basket"
              onClick={() => go("Journey")}
              className="bag"
            >
              <Bag />
              {trip.lines.length > 0 && <b>{trip.lines.length}</b>}
            </button>
          )}
          <button
            className="hamb"
            aria-label="Switch portal"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <List />}
          </button>
        </div>
        {menu && (
          <div className="pop">
            <small>Demo portals</small>
            {roles.map((r) => (
              <button
                key={r}
                onClick={() => go(r === "Visitor" ? "Explore" : r)}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </header>
      <main>
        {role !== "Visitor" && (
          <div className="portal-back">
            <button className="link" onClick={() => go("Explore")}>
              <ArrowLeft size={17} /> Back to visitor site
            </button>
          </div>
        )}
        {hero && <Explore {...ctx} />}
        {tab === "Market" && <Market {...ctx} />}
        {tab === "Journey" && (
          <Planner
            key={shared ? "shared" : example ? "example" : "own"}
            {...ctx}
          />
        )}
        {tab === "Profile" && <Profile {...ctx} />}
        {tab === "Business" && <Business {...ctx} />}
        {commercial && <Supply {...ctx} />}
        {["Terms", "Privacy"].includes(tab) && <Legal tab={tab} />}
      </main>
      <footer>
        <span>
          RIHLA &nbsp; / &nbsp; Al Dhafra · Demo data · Illustrations and
          credited photos
        </span>
        <button onClick={() => go("Business")}>Business</button>
        <button onClick={() => go("Supply")}>Supply</button>
        <button onClick={() => go("Privacy")}>Privacy</button>
        <button onClick={() => go("Terms")}>Terms</button>
      </footer>
      {["Explore", "Market"].includes(tab) && !example && started(trip) && (
        <TripBar t={trip} go={go} />
      )}
      {hold && <Checkout {...ctx} />}
      {note && (
        <div role="status" className="notice">
          {note}
        </div>
      )}
    </>
  );
}
