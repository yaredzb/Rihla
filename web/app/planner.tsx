import { useState, useEffect, useRef } from "react";
import { api, empty, Rec, list, Line } from "./shared";
import Intake from "./intake";
import Results from "./results";
import { StepRail, PlanBar, Options, Decision, describeChange } from "./studio";
export const presets: Record<string, number[]> = {
  Balanced: [40, 30, 30],
  "Best value": [100, 0, 0],
  "Most convenient": [0, 100, 0],
  "Community first": [0, 0, 100],
};
export default function Planner(ctx: any) {
  const { db, t, patch, line, notify, act, setHold } = ctx;
  const [p, result] = useState<Rec>(),
    [options, setOptions] = useState<Record<string, Rec>>({}),
    [busy, wait] = useState(false),
    [advanced, expand] = useState(false),
    [changes, setChanges] = useState<string[]>([]),
    [attempt, retry] = useState(0),
    [holding, hold] = useState(false);
  const [failure, fail] = useState("");
  const last = useRef<{ p?: Rec; t?: Rec }>({});
  const revision = JSON.stringify([t, db.vendors]);
  const ready = !!(t.lines.length || t.stops.length);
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
        setChanges(
          describeChange(db, last.current.p!, data, last.current.t!, t),
        );
        last.current = { p: data, t };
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
  return (
    <section className={"wrap planner " + (t.delivery ? "supply" : "")}>
      {!t.delivery && (
        <div className="heading studio-head">
          <div>
            <small>Al Dhafra / Journey studio</small>
            <h1>Your journey</h1>
            <p className="lede">
              Add places and the things you need. RIHLA compares every way to
              source them from local suppliers and plans pickup on your route.
            </p>
          </div>
          <StepRail t={t} p={p} />
        </div>
      )}
      <div className="columns">
        <div>
          {!t.delivery && (
            <section id="step-describe" className="step">
              <h2 className="step-title">
                <span>01</span>Describe your trip
              </h2>
              <Intake {...ctx} />
            </section>
          )}
          <section id="step-shape" className="step">
            {!t.delivery && (
              <h2 className="step-title">
                <span>02</span>Shape the details
              </h2>
            )}
            <div className="block">
              <div className="row">
                <h3>{t.delivery ? "Delivery" : "Trip details"}</h3>
                <button
                  className="link"
                  onClick={() =>
                    patch({
                      ...empty,
                      ...(t.delivery ? {} : ctx.defaults),
                      delivery: t.delivery,
                    })
                  }
                >
                  Reset draft
                </button>
              </div>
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
                            [k]: Math.min(
                              i ? 60 : 14,
                              Math.max(1, +e.target.value || 1),
                            ),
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
                    onChange={(e) =>
                      patch({ budget: Math.round(+e.target.value * 100) })
                    }
                  />
                </label>
              </div>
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
              {!t.delivery && (
                <>
                  <p>Stops & experiences</p>
                  <div className="choices">
                    {list(db.places).map((x) => (
                      <button
                        key={x.id}
                        aria-pressed={t.stops.includes(x.id)}
                        onClick={() =>
                          patch({
                            stops: t.stops.includes(x.id)
                              ? t.stops.filter((a: string) => a !== x.id)
                              : [...t.stops, x.id],
                          })
                        }
                      >
                        {x.name}
                        {x.price ? " · AED " + x.price / 100 : ""}
                      </button>
                    ))}
                  </div>
                  <label>
                    <input
                      type="checkbox"
                      checked={t.accessible}
                      onChange={(e) => patch({ accessible: e.target.checked })}
                    />{" "}
                    Step-free visits only
                  </label>
                </>
              )}
            </div>
            <div className="block">
              <h3>Shopping list</h3>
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
                  <select
                    aria-label="Supplier"
                    value={l.vendor || ""}
                    onChange={(e) =>
                      line(l.item, l.qty, { vendor: e.target.value })
                    }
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
              <label>
                <input
                  type="checkbox"
                  checked={t.localOnly}
                  onChange={(e) => patch({ localOnly: e.target.checked })}
                />{" "}
                Independent local suppliers only
              </label>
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
            {t.delivery ? "Review quote" : "See my plans"}
          </button>
        </div>
        <div id="results" className={"studio " + (busy && p ? "stale" : "")}>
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
          <section id="step-review" className="step">
            <h2 className="step-title">
              {!t.delivery && <span>03</span>}
              {t.delivery ? "Compare quotes" : "Choose your plan"}
            </h2>
            {ready && !!t.lines.length && !p?.error && (
              <>
                <p className="lede">
                  Each card is a full plan for the same items and stops. Pick
                  the balance of price, time and local spending you want.
                </p>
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
          </section>
        </div>
      </div>
    </section>
  );
}
