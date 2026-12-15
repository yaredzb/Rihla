"use client";
import { useState, useEffect, useRef } from "react";
import { Bag, CaretDown, UserCircle, List, X } from "@phosphor-icons/react";
import { api, empty, Trip, Rec, Line } from "./shared";
import { Explore } from "./explore";
import Planner from "./planner";
import { Legal } from "./portals";
import Profile from "./profile";
import { Checkout } from "./checkout";
import { Business } from "./business";
import { Supply } from "./supply";
import { Market } from "./market";
const tabs = ["Explore", "Market", "Journey", "Profile"];
const roles = ["Visitor", "Business", "Supply"];
export default function Home() {
  const [db, setDb] = useState<Rec>(),
    [tab, setTab] = useState("Explore"),
    [menu, setMenu] = useState(false);
  const [trip, setTrip] = useState<Trip>(empty),
    [supply, setSupply] = useState<Trip>({ ...empty, delivery: true });
  const [name, setName] = useState("");
  const [defaults, setDefaults] = useState<Partial<Trip>>({});
  const [saved, save] = useState<string[]>([]),
    [note, msg] = useState(""),
    [ready, start] = useState(false);
  const [hold, setHold] = useState<Rec | null>(null),
    [upload, setUpload] = useState(false);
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
  function go(next: string, file = false) {
    setTab(next);
    setMenu(false);
    setUpload(file);
    location.hash = next;
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const hash = () => {
      const key = location.hash.slice(1);
      setTab(
        [...tabs, ...roles, "Privacy", "Terms"].includes(key) ? key : "Explore",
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
        JSON.stringify({ trip, supply, saved, hold, name, defaults }),
      );
  }, [trip, supply, saved, ready, hold, name, defaults]);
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
    upload,
    setUpload,
    setHold,
    hold,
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
          {(role === "Business"
            ? ["Overview", "Orders", "Catalogue", "Insights"]
            : role === "Supply"
              ? ["Supply", "Schedule", "Deliveries", "Impact"]
              : tabs
          ).map((name) => (
            <button
              aria-current={name === tab ? "page" : undefined}
              key={name}
              onClick={() => {
                if (role === "Visitor") return go(name);
                if (name === "Overview" || name === "Supply")
                  return window.scrollTo(0, 0);
                const el = document.getElementById(name);
                if (el) el.scrollIntoView();
                else notify("Select a goods supplier to manage inventory.");
              }}
            >
              {name}
            </button>
          ))}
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
        {hero && <Explore {...ctx} />}
        {tab === "Market" && <Market {...ctx} />}
        {tab === "Journey" && <Planner {...ctx} />}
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
      {hold && <Checkout {...ctx} />}
      {note && (
        <div role="status" className="notice">
          {note}
        </div>
      )}
    </>
  );
}
