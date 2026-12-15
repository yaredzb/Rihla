import { useState } from "react";
import { Rec, money, Price, api, Picture } from "./shared";
import Atlas from "./atlas";
import { Compare, Impact } from "./impact";
export default function Results({
  p,
  db,
  t,
  patch,
  setHold,
  act,
  notify,
  updating,
}: any) {
  const [reason, show] = useState(""),
    [busy, set] = useState(false);
  const r = p.route;
  const ready = !!(t.lines.length || t.stops.length);
  const switchPickup = () => patch({ split: !p.direct });
  return (
    <>
      {!t.delivery && (
        <>
          <Atlas db={db} nodes={r.nodes} />
          <div className="row">
            <b>{(r.meters / 1000).toFixed(1)} km</b>
            <span>
              {Math.floor(r.minutes / 60)}h {r.minutes % 60}m incl. stops
            </span>
          </div>
          {r.nodes.map((n: number, i: number) => {
            const m = r.times[i];
            return (
              <div className="row stop" key={i}>
                <div>
                  {db.towns[n]}
                  {p.items.some((x: Rec) => x.pickup === n) && " · Pickup"}
                  {t.stops
                    .filter((k: string) => db.places[k].town === n)
                    .map((k: string) => (
                      <p key={k}>
                        {db.places[k].name} · {db.places[k].minutes} min
                      </p>
                    ))}
                </div>
                <span>
                  Day {Math.floor(m / 1440) + 1} ·{" "}
                  {String(8 + Math.floor((m % 1440) / 60)).padStart(2, "0")}:
                  {String(m % 60).padStart(2, "0")}
                </span>
              </div>
            );
          })}
          <p className="hint">
            Modeled local times · Day starts at 08:00 · Demo visits and
            collection until 18:00.
          </p>
        </>
      )}
      {!!t.lines.length && (
        <div className="block">
          <h3>{t.delivery ? "Delivery" : "Collection"}</h3>
          {p.other ? (
            <>
              {[false, true].map((d) => (
                <label className="row" key={String(d)}>
                  <span>
                    <input
                      type="radio"
                      checked={d === p.direct}
                      onChange={switchPickup}
                    />
                    {d ? "Hub + farm visit" : "One pickup"}
                  </span>
                  {money(d ? p.splitTotal : p.singleTotal)}
                </label>
              ))}
              {(() => {
                const dm = p.other.route.minutes - r.minutes,
                  dk = Math.round((p.other.route.meters - r.meters) / 1000),
                  moves = p.other.hub !== p.hub;
                return (
                  <p className={dm > 30 || dk > 30 ? "warn" : ""}>
                    Switching costs {money(Math.abs(p.other.total - p.total))}{" "}
                    {p.other.total > p.total ? "more" : "less"} and takes{" "}
                    {Math.abs(dm)} min {dm >= 0 ? "longer" : "less"}
                    {dk
                      ? ", " +
                        Math.abs(dk) +
                        " km " +
                        (dk > 0 ? "further" : "shorter")
                      : ""}
                    .{" "}
                    {moves &&
                      "The hub moves to " + db.towns[p.other.hub] + ". "}
                    {money(p.other.local)} spent locally.
                  </p>
                );
              })()}
            </>
          ) : (
            <p>
              {db.towns[p.hub]} ·{" "}
              {t.delivery
                ? "Consolidated delivery"
                : p.direct
                  ? "Hub + farm visit"
                  : "One consolidated pickup"}
            </p>
          )}
        </div>
      )}
      <div className="block">
        <h2>{t.delivery ? "Supply quote" : "Your basket"}</h2>
        {!ready && (
          <p>Choose a stop or item to start. Your plan updates as you edit.</p>
        )}
        {p.items.map((x: Rec) => (
          <div className="row stop" key={x.item + x.vendor}>
            <div className="thumb">
              <Picture
                id={db.products[x.item].pic}
                ar={db.products[x.item].ar}
              />
            </div>
            <div className="grow">
              <b>{db.products[x.item].name}</b>
              <br />
              {x.qty} × {db.products[x.item].unit}
              <br />
              {x.name} · {db.towns[x.pickup]}
            </div>
            {money(x.qty * x.price)}
          </div>
        ))}
        {t.stops.map((k: string) => (
          <Price
            key={k}
            label={db.places[k].name + " × " + t.people}
            n={db.places[k].price * t.people}
          />
        ))}
        <Price
          label={t.delivery ? "Procurement service" : "Transaction fee"}
          n={p.service}
        />
        <Price
          label={t.delivery ? "Delivery" : "Collection"}
          n={p.spend.Fulfilment - p.service}
        />
        <div className="total">
          <Price label="Total" n={p.total} />
        </div>
        {t.budget > 0 && (
          <Price label="Budget remaining" n={t.budget - p.total} />
        )}
        {Object.keys(t.caps).map((k) => (
          <Price
            key={k}
            label={k + " remaining"}
            n={t.caps[k] - (p.spend[k] || 0)}
          />
        ))}
        <p className="hint">
          Demo prices ·{" "}
          {p.optimal ? "Optimal for selected constraints" : "Feasible plan"} ·
          Excludes fuel and unpriced costs.
        </p>
        {ready && (
          <button
            className="btn wide"
            disabled={busy || updating}
            onClick={async () => {
              set(true);
              await act("hold", { trip: t, accepted: p }, setHold);
              set(false);
            }}
          >
            {updating ? "Updating plan…" : "Continue to checkout"}
          </button>
        )}
      </div>
      {!!t.lines.length && (
        <>
          <details>
            <summary>Why this plan?</summary>
            <p>
              Compared eligible hubs and suppliers within your limits. The
              solver weighted cost {t.weights[0]}%, convenience {t.weights[1]}%
              and community {t.weights[2]}%.{" "}
              {new Set(p.items.map((x: Rec) => x.vendor)).size} suppliers can
              prepare the requested packs.
            </p>
            {db.online && (
              <button
                className="link"
                onClick={async () => {
                  try {
                    show((await api("explain", t)).text);
                  } catch {
                    notify("Explanation unavailable");
                  }
                }}
              >
                Explain with AI
              </button>
            )}
            <p>{reason}</p>
          </details>
          {!t.delivery && <Compare db={db} t={t} p={p} />}
          <Impact items={p.items} db={db} />
        </>
      )}
    </>
  );
}
