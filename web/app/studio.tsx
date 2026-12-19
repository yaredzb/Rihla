// Journey studio pieces: live plan bar, plan comparison,
// change summary and the decision card for plans that cannot be met.
import {
  ArrowRight,
  ArrowsClockwise,
  Check,
  Warning,
} from "@phosphor-icons/react";
import { Rec, money } from "./shared";
import { driving, duration } from "./itinerary";

const scroll = (id: string) =>
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });

export const goods = (p: Rec) =>
  p.items.reduce((n: number, i: Rec) => n + i.qty * i.price, 0);
const share = (p: Rec) => {
  const g = goods(p);
  return g ? Math.round((100 * p.local) / g) : 0;
};
const sig = (p?: Rec) =>
  !p || p.error
    ? "none"
    : JSON.stringify([
        p.hub,
        p.direct,
        p.items.map((i: Rec) => [i.item, i.vendor, i.qty]).sort(),
      ]);
const signed = (n: number) => (n > 0 ? "+" : "−") + money(Math.abs(n));

export function PlanBar({
  db,
  t,
  p,
  busy,
  failure,
  retry,
  checkout,
  holding,
}: any) {
  const ok = p && !p.error;
  const ready = !!(t.lines.length || t.stops.length);
  return (
    <div
      id="plan-total"
      className={"planbar " + (busy ? "busy" : "")}
      role="status"
      aria-live="polite"
    >
      {failure ? (
        <div className="planbar-msg">
          <Warning size={20} />
          <span>
            Couldn’t update the plan.{p ? " Showing the last result." : ""}
          </span>
          <button className="link" onClick={retry}>
            <ArrowsClockwise size={16} /> Retry
          </button>
        </div>
      ) : !ready ? (
        <div className="planbar-msg">
          Add a stop or a product to see a plan.
        </div>
      ) : !p ? (
        <div className="planbar-msg">Calculating your options…</div>
      ) : p.error ? (
        <div className="planbar-msg">
          <Warning size={20} /> This plan needs a decision.
          <button className="link" onClick={() => scroll("step-review")}>
            See options
          </button>
        </div>
      ) : (
        <>
          <dl>
            <div>
              <dt>Total</dt>
              <dd className="big">{money(p.total)}</dd>
            </div>
            {!!t.lines.length && (
              <div>
                <dt>Spent locally</dt>
                <dd>
                  {money(p.local)} <small>{share(p)}%</small>
                </dd>
              </div>
            )}
            {!t.delivery && (
              <div className="desk">
                <dt>Route</dt>
                <dd>
                  {(p.route.meters / 1000).toFixed(0)} km ·{" "}
                  {duration(driving(p))} driving
                </dd>
              </div>
            )}
          </dl>
          <span className="planbar-state">
            {busy
              ? "Updating…"
              : p.optimal
                ? "Best for your limits"
                : "Feasible plan"}
          </span>
          {t.delivery && (
            <button className="btn mob" onClick={() => scroll("step-review")}>
              View plan
            </button>
          )}
          <button
            className={"btn " + (t.delivery ? "desk" : "")}
            disabled={holding || busy}
            onClick={checkout}
          >
            Checkout <ArrowRight />
          </button>
        </>
      )}
      {ok && busy && <span className="planbar-progress" aria-hidden="true" />}
      {!ok && !failure && busy && ready && (
        <span className="planbar-progress" aria-hidden="true" />
      )}
    </div>
  );
}

// One plain sentence: what this plan costs and gives against the cheapest one.
function reason(p: Rec, base: Rec, delivery: boolean) {
  if (p === base)
    return p.local
      ? "The lowest total."
      : "The lowest total, but nothing goes to local businesses.";
  const more = p.total - base.total,
    local = p.local - base.local,
    mins = delivery ? 0 : driving(p) - driving(base);
  const gains = [
    local > 0 && money(local) + " more goes to local businesses",
    mins < 0 && "you save " + -mins + " min",
  ].filter(Boolean);
  const costs = [
    local < 0 && money(-local) + " less goes to local businesses",
    mins >= 15 && "it takes " + mins + " min longer",
  ].filter(Boolean);
  return (
    (more ? money(more) + " more than the lowest" : "The same price") +
    (gains.length ? ", and " + gains.join(" and ") : "") +
    (costs.length ? ", but " + costs.join(" and ") : "") +
    "."
  );
}

// Compare the plan each preset produces and group identical outcomes.
export function Options({ db, t, options, presets, patch, current }: any) {
  const rows: { names: string[]; w: number[]; p: Rec }[] = [];
  const custom = !Object.values(presets).some(
    (w: any) => String(w) === String(t.weights),
  );
  const entries: [string, number[], Rec][] = Object.entries(presets).map(
    ([k, w]: any) => [k, w, options[k]],
  );
  if (custom && current) entries.push(["Your mix", t.weights, current]);
  for (const [name, w, p] of entries) {
    if (!p || p.error) continue;
    const same = rows.find((r) => sig(r.p) === sig(p));
    if (same) same.names.push(name);
    else rows.push({ names: [name], w, p });
  }
  if (!rows.length) return null;
  rows.sort((a, b) => a.p.total - b.p.total);
  return (
    <div className="options" id="plan-options">
      {rows.map((r) => {
        const on = r.names.some(
          (n) =>
            String(n === "Your mix" ? t.weights : presets[n]) ===
            String(t.weights),
        );
        const p = r.p,
          local = p.items.filter((i: Rec) => i.local);
        const firms = new Set(local.map((i: Rec) => i.vendor)).size,
          towns = new Set(local.map((i: Rec) => i.town)).size;
        return (
          <button
            key={r.names.join()}
            className="option"
            aria-pressed={on}
            onClick={() => patch({ weights: r.w })}
          >
            <small>{r.names.join(" · ")}</small>
            <b>{money(p.total)}</b>
            <span className="delta">{reason(p, rows[0].p, t.delivery)}</span>
            <span className="meter" aria-hidden="true">
              <i style={{ width: share(p) + "%" }} />
            </span>
            <span>
              {share(p)}% local · {money(p.local)}
            </span>
            <span>
              {firms} local {firms === 1 ? "business" : "businesses"} · {towns}{" "}
              {towns === 1 ? "community" : "communities"}
            </span>
            {!t.delivery && (
              <span>
                {duration(driving(p))} driving · pickup {db.towns[p.hub]}
              </span>
            )}
            {on && (
              <em className="chosen">
                <Check size={14} weight="bold" /> Selected
              </em>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function describeChange(
  db: Rec,
  before: Rec,
  after: Rec,
  prevT: Rec,
  t: Rec,
) {
  if (!before || before.error || !after || after.error) return [];
  if (sig(before) === sig(after) && before.total === after.total) {
    return String(prevT.weights) !== String(t.weights)
      ? ["The same plan still wins under these priorities."]
      : [];
  }
  const out: string[] = [];
  if (after.total !== before.total)
    out.push(signed(after.total - before.total) + " total");
  if (after.local !== before.local)
    out.push(signed(after.local - before.local) + " spent locally");
  const names = (p: Rec) => new Set<string>(p.items.map((i: Rec) => i.name));
  const was = names(before),
    now = names(after);
  const added = [...now].filter((n) => !was.has(n)),
    gone = [...was].filter((n) => !now.has(n));
  if (added.length) out.push("adds " + added.join(", "));
  if (gone.length) out.push("drops " + gone.join(", "));
  if (!t.delivery && after.route && before.route) {
    const dm = driving(after) - driving(before);
    if (dm) out.push((dm > 0 ? "+" : "−") + Math.abs(dm) + " min on the road");
    if (after.hub !== before.hub && after.hub != null)
      out.push("pickup moves to " + db.towns[after.hub]);
  }
  return out;
}

// Infeasible plans: state the conflict, then each way out with what it changes.
export function Decision({ db, t, p, patch, act, notify }: any) {
  const alt = p.alternative;
  return (
    <div className="decision">
      <small>Needs a decision</small>
      <h3>{p.error}</h3>
      <p>
        Nothing has changed in your draft. Choose one way forward or edit your
        details.
      </p>
      {p.short?.map((k: string) => (
        <p key={k} className="short">
          <Warning size={18} /> Not enough {db.products[k].name} across
          reachable suppliers.
        </p>
      ))}
      <div className="ways">
        {alt && (
          <article>
            <small>Raise the limits</small>
            <b>{money(alt.total)}</b>
            <p>
              Lowest cost that meets every item and stop. Budget becomes{" "}
              {money(Math.max(t.budget, alt.total))} and the priority switches
              to best value.
            </p>
            <p className={alt.local ? "" : "warn"}>
              {alt.local
                ? money(alt.local) + " spent with local businesses"
                : "No spending with local businesses in this plan"}
            </p>
            <button
              className="btn"
              onClick={() => {
                const caps = { ...t.caps };
                for (const k in caps)
                  caps[k] = Math.max(caps[k], alt.spend[k] || 0);
                patch({
                  caps,
                  budget: Math.max(t.budget, alt.total),
                  weights: [100, 0, 0],
                });
              }}
            >
              Accept revised limits
            </button>
          </article>
        )}
        {p.pickupOption && (
          <article>
            <small>Collect at the farm</small>
            <b>{money(p.pickupOption.total)}</b>
            <p>
              Pick up farm goods during your grove visit and the rest at a hub.
            </p>
            <button className="btn" onClick={() => patch({ split: true })}>
              Use farm and hub pickup
            </button>
          </article>
        )}
        {p.replacements?.map((a: Rec) => (
          <article key={a.old}>
            <small>Swap a product</small>
            <b>{money(a.total)}</b>
            <p>
              {db.products[a.old].name} → {db.products[a.new].name}.{" "}
              {money(a.local)} local · {a.minutes} min. Your supplier choice for
              this item is cleared.
            </p>
            <button className="btn" onClick={() => patch({ lines: a.lines })}>
              Accept substitution
            </button>
          </article>
        ))}
      </div>
      {!!p.short?.length && (
        <button
          className="link"
          onClick={() =>
            act("unmet", t, () => notify("Demand recorded for local suppliers"))
          }
        >
          Tell local suppliers this was unavailable
        </button>
      )}
    </div>
  );
}
