import { useState, useEffect } from "react";
import { api, empty, Rec, list, Line } from "./shared";
import Intake from "./intake";
import Results from "./results";
export const presets: Record<string, number[]> = {
  Balanced: [40, 30, 30],
  "Best value": [100, 0, 0],
  "Most convenient": [0, 100, 0],
  "Community first": [0, 0, 100],
};
export default function Planner(ctx: any) {
  const { db, t, patch, line, notify, act } = ctx;
  const [p, result] = useState<Rec>(),
    [busy, wait] = useState(false),
    [advanced, expand] = useState(false);
  const [failure, fail] = useState("");
  const revision = JSON.stringify([t, db.vendors]);
  useEffect(() => {
    let live = true;
    wait(true);
    fail("");
    result(undefined);
    const id = setTimeout(async () => {
      try {
        const data = await api("plan", t);
        if (live) result(data);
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
  }, [revision]);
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
        <div className="heading">
          <small>Al Dhafra / Trip planner</small>
          <h1>Your journey</h1>
        </div>
      )}
      <div className="columns">
        <div>
          {!t.delivery && <Intake {...ctx} />}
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
                      onChange={(e) => patch({ [k]: +e.target.value })}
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
                {[
                  "Groceries",
                  "Equipment",
                  "Dining",
                  "Experiences",
                  "Fulfilment",
                ].map((k) => (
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
          <div className="block">
            <h3>Your priorities</h3>
            <div className="choices">
              {Object.keys(presets).map((k) => (
                <button
                  key={k}
                  aria-pressed={String(t.weights) === String(presets[k])}
                  onClick={() => patch({ weights: presets[k] })}
                >
                  {k}
                </button>
              ))}
            </div>
            <button className="link" onClick={() => expand(!advanced)}>
              Customize priorities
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
          </div>
          <button
            className="btn"
            onClick={() =>
              document
                .getElementById("results")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            {t.delivery ? "Review quote" : "Optimize my journey"}
          </button>
        </div>
        <div id="results">
          {busy && <div className="skeleton">Calculating your options…</div>}
          {failure && <p>{failure}</p>}
          {p?.error ? (
            <div className="block">
              <h3>{p.error}</h3>
              {p.pickupOption && (
                <button className="btn" onClick={() => patch({ split: true })}>
                  Use farm and hub pickup · AED {p.pickupOption.total / 100}
                </button>
              )}
              <p>Review the selected products, spending limits and stops.</p>
              {p.short.map((k: string) => (
                <p key={k}>Insufficient supply for {db.products[k].name}.</p>
              ))}
              {p.replacements?.map((a: Rec) => (
                <div key={a.old} className="line">
                  <p>
                    Swap {db.products[a.old].name} for {db.products[a.new].name}{" "}
                    and reselect the supplier. AED {a.total / 100} total · AED{" "}
                    {a.local / 100} local · {a.minutes} min
                  </p>
                  <button
                    className="btn"
                    onClick={() => patch({ lines: a.lines })}
                  >
                    Accept substitution
                  </button>
                </div>
              ))}
              {!!p.short.length && (
                <button
                  className="btn"
                  onClick={() =>
                    act("unmet", t, () => notify("Demand recorded"))
                  }
                >
                  Report unmet demand
                </button>
              )}
              {p.alternative && (
                <>
                  <p>
                    Lowest cost found without caps · AED{" "}
                    {p.alternative.total / 100}. Keep your requirements and
                    raise only the limits below this plan.
                  </p>
                  <button
                    className="btn"
                    onClick={() => {
                      const caps = { ...t.caps };
                      for (const k in caps)
                        caps[k] = Math.max(
                          caps[k],
                          p.alternative.spend[k] || 0,
                        );
                      patch({
                        caps,
                        budget: Math.max(t.budget, p.alternative.total),
                        weights: [100, 0, 0],
                      });
                    }}
                  >
                    Accept revised limits & best value
                  </button>
                </>
              )}
            </div>
          ) : (
            p && <Results {...ctx} p={p} />
          )}
        </div>
      </div>
    </section>
  );
}
