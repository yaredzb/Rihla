import { useState, useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, X } from "@phosphor-icons/react";
import { api, empty, Rec, list, Line, money } from "./shared";
import Intake from "./intake";
import Results from "./results";
import { PlanBar, Options, Decision, describeChange } from "./studio";
import { Rail, Tips, Collect, started, summary } from "./flow";
import { journeys } from "./region";
export const presets: Record<string, number[]> = {
  Balanced: [40, 30, 30],
  "Best value": [100, 0, 0],
  "Most convenient": [0, 100, 0],
  "Community first": [0, 0, 100],
};
export default function Planner(ctx: any) {
  const { db, t, patch, line, act, setHold, go, step, placed, example } = ctx;
  const { reading, setReading, startExample, endExample } = ctx;
  const { shared, keepShared } = ctx;
  const [p, result] = useState<Rec>(),
    [options, setOptions] = useState<Record<string, Rec>>({}),
    [busy, wait] = useState(false),
    [advanced, expand] = useState(false),
    [changes, setChanges] = useState<string[]>([]),
    [attempt, retry] = useState(0),
    [holding, hold] = useState(false),
    [tips, showTips] = useState(true);
  const [failure, fail] = useState("");
  const last = useRef<{ p?: Rec; t?: Rec }>({});
  const source = useRef<Rec>(t); // the trip the current plan was made for
  const revision = JSON.stringify([t, db.vendors]);
  const ready = started(t);
  // The address carries the step, so Back and shared links work.
  const asked = step || (ready ? "check" : "describe");
  const view = asked === "compare" && !ready ? "describe" : asked;
  const title = useRef<HTMLHeadingElement>(null),
    seen = useRef(view);
  useEffect(() => {
    if (t.delivery || seen.current === view) return;
    seen.current = view;
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [view]);
  useEffect(() => {
    let live = true;
    wait(true);
    fail("");
    // The previous plan stays visible, dimmed, until the new one arrives.
    const id = setTimeout(async () => {
      try {
        const preset = Object.entries(presets).find(
          ([, w]) => String(w) === String(t.weights),
        );
        const compare = t.lines.length ? Object.entries(presets) : [];
        const [current, ...rest] = await Promise.all([
          preset && t.lines.length ? null : api("plan", t),
          ...compare.map(([, w]) =>
            api("plan", { ...t, weights: w }).catch(() => null),
          ),
        ]);
        if (!live) return;
        const byName: Record<string, Rec> = {};
        compare.forEach(([k], i) => (byName[k] = rest[i]));
        const data = current || byName[preset![0]];
        if (!data) throw Error("Plan unavailable");
        source.current = t;
        setOptions(byName);
        result(data);
      } catch (e: any) {
        if (live) fail(e.message);
      } finally {
        if (live) wait(false);
      }
    }, 280);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [revision, attempt]);
  // "What changed" compares against the last plan the visitor actually saw.
  useEffect(() => {
    if (!t.delivery && view === "describe") last.current = {};
    if (!p || !ready || (!t.delivery && view !== "compare")) return;
    const { p: was, t: from } = last.current;
    setChanges(was ? describeChange(db, was, p, from!, source.current) : []);
    last.current = { p, t: source.current };
  }, [p, view]);
  async function checkout() {
    if (!p || p.error) return;
    hold(true);
    await act("hold", { trip: t, accepted: p }, setHold);
    hold(false);
  }
  function adjust(i: number, n: number) {
    const a = (i + 1) % 3,
      b = (i + 2) % 3,
      w = [...t.weights];
    w[i] = n;
    w[a] = Math.round((100 - n) * (w[a] + w[b] ? w[a] / (w[a] + w[b]) : 0.5));
    w[b] = 100 - n - w[a];
    patch({ weights: w });
  }
  const supplier = (l: Line) => {
    const pick = (
      <select
        aria-label="Supplier"
        value={l.vendor || ""}
        onChange={(e) => line(l.item, l.qty, { vendor: e.target.value })}
      >
        <option value="">Choose automatically</option>
        {db.vendors
          .filter((v: Rec) => v.prices[l.item])
          .map((v: Rec) => (
            <option value={v.id} key={v.id}>
              {v.name} · AED {v.prices[l.item] / 100}
            </option>
          ))}
      </select>
    );
    if (t.delivery) return pick;
    const named = db.vendors.find((v: Rec) => v.id === l.vendor);
    return (
      <details className="quiet">
        <summary>
          Supplier: {named ? named.name : "we’ll compare them for you"}
        </summary>
        {pick}
      </details>
    );
  };
  // How this line was read from the visitor's own words.
  const notes = (l: Line) => (
    <>
      {reading?.wrote[l.item] && (
        <p className="wrote">
          You wrote “{reading.wrote[l.item]}”
          {reading.amounts.includes(l.item) &&
            ". We couldn’t convert that amount, so please check the quantity"}
        </p>
      )}
      {l.receipt != null && (
        <label>
          Receipt total for this quantity · AED
          <input
            type="number"
            min={0}
            value={l.receipt / 100}
            onChange={(e) =>
              line(l.item, l.qty, {
                receipt: Math.max(0, Math.round(+e.target.value * 100)),
              })
            }
          />
        </label>
      )}
    </>
  );
  const reset = () => {
    setReading(null);
    patch({
      ...empty,
      ...(t.delivery ? {} : ctx.defaults),
      delivery: t.delivery,
    });
  };
  const tripFields = (
    <div className="fields">
      {(t.delivery ? ["end"] : ["origin", "end"]).map((key) => (
        <label key={key}>
          {key === "origin" ? "From" : "Destination"}
          <select
            value={t[key]}
            onChange={(e) => patch({ [key]: +e.target.value })}
          >
            {db.towns.map(
              (x: string, i: number) =>
                (key === "origin"
                  ? i <= 4
                  : i > 0 && i <= (t.delivery ? 4 : 5)) && (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ),
            )}
          </select>
        </label>
      ))}
      {!t.delivery &&
        ["days", "people"].map((k, i) => (
          <label key={k}>
            {i ? "Travellers" : "Days"}
            <input
              type="number"
              value={t[k]}
              min={1}
              max={i ? 60 : 14}
              onChange={(e) =>
                patch({
                  [k]: Math.min(i ? 60 : 14, Math.max(1, +e.target.value || 1)),
                })
              }
            />
          </label>
        ))}
      <label>
        Budget · AED
        <input
          type="number"
          min={0}
          value={t.budget ? t.budget / 100 : ""}
          placeholder="No limit"
          onChange={(e) => patch({ budget: Math.round(+e.target.value * 100) })}
        />
      </label>
    </div>
  );
  const caps = (
    <details>
      <summary>Category limits</summary>
      <div className="fields">
        {(
          db.categories || [
            "Groceries",
            "Equipment",
            "Dining",
            "Experiences",
            "Fulfilment",
          ]
        ).map((k: string) => (
          <label key={k}>
            {k} · AED
            <input
              type="number"
              min="0"
              value={t.caps[k] != null ? t.caps[k] / 100 : ""}
              onChange={(e) => {
                const caps = { ...t.caps };
                if (!e.target.value) delete caps[k];
                else caps[k] = Math.round(+e.target.value * 100);
                patch({ caps });
              }}
            />
          </label>
        ))}
      </div>
    </details>
  );
  const goods = (
    <>
      {t.lines.map((l: Line) => (
        <div className="line" key={l.item}>
          <div className="row">
            <b>
              {db.products[l.item].name} · {db.products[l.item].unit}
            </b>
            <input
              aria-label="Quantity"
              type="number"
              min="1"
              max="500"
              value={l.qty}
              onChange={(e) =>
                line(l.item, Math.max(1, +e.target.value), {
                  receipt: null,
                })
              }
            />
            <button className="link" onClick={() => line(l.item, 0)}>
              Remove
            </button>
          </div>
          {!t.delivery && notes(l)}
          {supplier(l)}
        </div>
      ))}
      <select
        aria-label="Add product"
        value=""
        onChange={(e) => line(e.target.value, 1)}
      >
        <option value="" disabled>
          + Add product
        </option>
        {Object.keys(db.products)
          .filter((k) => !t.lines.some((x: Line) => x.item === k))
          .map((k) => (
            <option key={k} value={k}>
              {db.products[k].name}
            </option>
          ))}
      </select>
    </>
  );
  const localOnly = (
    <label>
      <input
        type="checkbox"
        checked={t.localOnly}
        onChange={(e) => patch({ localOnly: e.target.checked })}
      />{" "}
      Independent local suppliers only
    </label>
  );
  const bar = (
    <PlanBar
      db={db}
      t={t}
      p={p}
      busy={busy}
      failure={failure}
      retry={() => retry((n) => n + 1)}
      checkout={checkout}
      holding={holding}
    />
  );
  const plans = (
    <>
      {ready && !!t.lines.length && !p?.error && (
        <>
          <Options
            db={db}
            t={t}
            options={options}
            presets={presets}
            current={p}
            patch={patch}
          />
          <button className="link" onClick={() => expand(!advanced)}>
            {advanced ? "Hide fine-tuning" : "Fine-tune priorities"}
          </button>
          {advanced &&
            ["Affordability", "Convenience", "Community"].map((x, i) => (
              <label key={x}>
                {x} · {t.weights[i]}%
                <input
                  type="range"
                  value={t.weights[i]}
                  onChange={(e) => adjust(i, +e.target.value)}
                />
              </label>
            ))}
        </>
      )}
      {changes.length > 0 && !busy && (
        <p className="changed" role="status">
          <b>What changed</b> {changes.join(" · ")}
        </p>
      )}
      {!p && busy && ready && (
        <div className="skeleton">Calculating your options…</div>
      )}
      {p?.error ? (
        <Decision {...ctx} p={p} />
      ) : (
        p && <Results {...ctx} p={p} updating={busy} />
      )}
    </>
  );

  if (t.delivery)
    return (
      <section className="wrap planner supply">
        <div className="columns">
          <div>
            <section id="step-shape" className="step">
              <div className="block">
                <div className="row">
                  <h3>Delivery</h3>
                  <button className="link" onClick={reset}>
                    Reset draft
                  </button>
                </div>
                {tripFields}
                {caps}
              </div>
              <div className="block">
                <h3>Shopping list</h3>
                {goods}
                {localOnly}
              </div>
            </section>
            <button
              className="btn mob-only wide"
              onClick={() =>
                document
                  .getElementById("step-review")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Review quote
            </button>
          </div>
          <div id="results" className={"studio " + (busy && p ? "stale" : "")}>
            {bar}
            <section id="step-review" className="step">
              <h2 className="step-title">Compare quotes</h2>
              {plans}
            </section>
          </div>
        </div>
      </section>
    );

  const toggle = (id: string) =>
    patch({
      stops: t.stops.includes(id)
        ? t.stops.filter((a: string) => a !== id)
        : [...t.stops, id],
    });
  const hints = list(db.places).filter(
    (x) => reading?.interests.includes(x.kind) && !t.stops.includes(x.id),
  );
  const own = () => {
    endExample();
    go("Journey/describe");
  };
  const [heading, lede] = (
    {
      describe: [
        "Tell us about your trip",
        "Write it the way you’d tell a friend. We’ll turn it into stops and a shopping list you can edit.",
      ],
      check: [
        "Check your trip",
        "Fix anything that isn’t right. Next, we compare every way to supply it.",
      ],
      compare: [
        "Compare your plans",
        "Same stops and items in every plan. Choose the mix of price, driving and local spending you like.",
      ],
      collect: ["Your order is confirmed", "Here’s where to go and when."],
    } as Record<string, string[]>
  )[view] || ["Your trip", ""];

  return (
    <section className={"wrap planner flow " + view}>
      {example && view !== "collect" && (
        <div className="example-bar">
          <span>
            {shared ? (
              <>
                <b>Shared trip</b> {t.people}{" "}
                {t.people === 1 ? "person" : "people"}, {t.days}{" "}
                {t.days === 1 ? "day" : "days"}, {db.towns[t.origin]} to{" "}
                {db.towns[t.end]}
              </>
            ) : (
              <>
                <b>Example trip</b> A family of five visiting Liwa for three
                days
              </>
            )}
          </span>
          {shared && (
            <button className="link" onClick={keepShared}>
              {started(example)
                ? "Replace my trip with this one"
                : "Use this trip"}
            </button>
          )}
          {!shared && !tips && view === "compare" && (
            <button className="link" onClick={() => showTips(true)}>
              Show tips
            </button>
          )}
          <button className="link" onClick={own}>
            {shared && started(example)
              ? "Back to my own trip"
              : "Start my own trip"}
          </button>
        </div>
      )}
      <div className="heading flow-head">
        <Rail view={view} t={t} placed={placed} go={go} />
        <h1 ref={title} tabIndex={-1}>
          {view === "collect" && !placed ? "Collect" : heading}
        </h1>
        {(view !== "collect" || placed) && <p className="lede">{lede}</p>}
      </div>

      {view === "describe" && (
        <>
          <div className="flow-narrow">
            {ready && !example && (
              <div className="draft">
                <span>
                  <b>Trip in progress</b> {summary(t)}. What you write here is
                  added to it.
                </span>
                <button className="link" onClick={reset}>
                  Start fresh
                </button>
              </div>
            )}
            <Intake {...ctx} />
            <div className="flow-alt">
              <button className="link" onClick={() => go("Journey/check")}>
                Choose places and items myself
              </button>
              {!example && (
                <button className="link" onClick={startExample}>
                  See an example
                </button>
              )}
            </div>
          </div>
          <h2 className="routes-title">Or start from a ready-made route</h2>
          <div className="routes">
            {journeys.map((j) => (
              <button
                key={j.id}
                onClick={() => {
                  setReading(null);
                  patch({ ...empty, ...ctx.defaults, ...j.trip } as any);
                  go("Journey/check");
                }}
              >
                <b>{j.title}</b>
                <span>
                  {j.trip.days} {j.trip.days > 1 ? "days" : "day"} ·{" "}
                  {j.trip.stops.length} stops · {j.trip.lines.length} items
                </span>
                <ArrowRight />
              </button>
            ))}
          </div>
        </>
      )}

      {view === "check" && (
        <>
          {reading &&
            (reading.unsure.length > 0 ||
              reading.notes.length > 0 ||
              hints.length > 0) && (
              <div className="ask">
                {reading.unsure.map((u: Rec, i: number) => {
                  const drop = () =>
                    setReading({
                      ...reading,
                      unsure: reading.unsure.filter(
                        (_: Rec, j: number) => j !== i,
                      ),
                    });
                  return (
                    <div key={u.said + i}>
                      <p>
                        We’re not sure we stock “{u.said}”. Is it one of these?
                      </p>
                      <div className="choices">
                        {u.options.map((k: string) => (
                          <button
                            key={k}
                            onClick={() => {
                              const had = t.lines.find(
                                (l: Line) => l.item === k,
                              );
                              line(k, Math.min(500, (had?.qty || 0) + u.qty));
                              drop();
                            }}
                          >
                            {db.products[k].name}
                          </button>
                        ))}
                        <button onClick={drop}>None of these</button>
                      </div>
                    </div>
                  );
                })}
                {hints.length > 0 && (
                  <div>
                    <p>Places that match what you described</p>
                    <div className="choices">
                      {hints.map((x) => (
                        <button key={x.id} onClick={() => toggle(x.id)}>
                          + {x.name}
                          {x.price ? " · " + money(x.price) + " per guest" : ""}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {reading.notes.length > 0 && (
                  <p>
                    <b>Not applied automatically</b> {reading.notes.join(" · ")}
                  </p>
                )}
              </div>
            )}
          <div className="columns">
            <div className="panel">
              <div className="row">
                <h2>Your trip</h2>
                <button className="link" onClick={reset}>
                  Clear all
                </button>
              </div>
              {tripFields}
              <h3>Stops</h3>
              <div className="choices">
                {t.stops.map((id: string) => (
                  <button
                    key={id}
                    className="chip"
                    aria-label={"Remove " + db.places[id].name}
                    onClick={() => toggle(id)}
                  >
                    {db.places[id].name} <X size={14} />
                  </button>
                ))}
              </div>
              <select
                aria-label="Add a stop"
                value=""
                onChange={(e) => toggle(e.target.value)}
              >
                <option value="" disabled>
                  + Add a stop
                </option>
                {list(db.places)
                  .filter((x) => !t.stops.includes(x.id))
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                      {x.price ? " · AED " + x.price / 100 + " per guest" : ""}
                    </option>
                  ))}
              </select>
            </div>
            <div className="panel">
              <div className="row">
                <h2>Shopping list</h2>
                <button className="link" onClick={() => go("Market")}>
                  Browse the market
                </button>
              </div>
              {goods}
            </div>
          </div>
          <details className="more">
            <summary>More options</summary>
            {localOnly}
            <label>
              <input
                type="checkbox"
                checked={t.accessible}
                onChange={(e) => patch({ accessible: e.target.checked })}
              />{" "}
              Step-free visits only
            </label>
            {caps}
          </details>
          <div className="flow-next">
            <button className="link" onClick={() => go("Journey/describe")}>
              <ArrowLeft /> Back
            </button>
            <span>
              {ready ? summary(t) : "Add a stop or an item to continue"}
            </span>
            <button
              className="btn"
              disabled={!ready}
              onClick={() => go("Journey/compare")}
            >
              Compare plans <ArrowRight />
            </button>
          </div>
        </>
      )}

      {view === "compare" && (
        <div id="results" className={"studio " + (busy && p ? "stale" : "")}>
          {bar}
          <section id="step-review" className="step">
            {plans}
          </section>
          <button className="link" onClick={() => go("Journey/check")}>
            <ArrowLeft /> Change my trip
          </button>
          {example && !shared && tips && p && !p.error && (
            <Tips close={() => showTips(false)} own={own} />
          )}
        </div>
      )}

      {view === "collect" && (
        <Collect db={db} go={go} placed={placed} notify={ctx.notify} />
      )}
    </section>
  );
}
