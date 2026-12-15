import { useState } from "react";
import { Rec, Line, money, Price } from "./shared";
export function Compare({ db, t, p }: any) {
  const refs = t.lines.map((l: Line) => {
    const prod = db.products[l.item];
    return {
      ...l,
      value: l.receipt ?? (prod.ref ? prod.ref * l.qty : null),
      current: p.items
        .filter((x: Rec) => x.item === l.item)
        .reduce((a: number, x: Rec) => a + x.qty * x.price, 0),
    };
  });
  const matched = refs.filter((r: Rec) => r.value != null);
  const full = refs.length === matched.length;
  const before = matched.reduce((a: number, r: Rec) => a + r.value, 0),
    now = matched.reduce((a: number, r: Rec) => a + r.current, 0);
  const diff = before - now - (full ? p.spend.Fulfilment : 0);
  return (
    <details>
      <summary>Compare conventional shopping</summary>
      {matched.some((r: Rec) => r.receipt != null) &&
        matched.some((r: Rec) => r.receipt == null) && (
          <p>Mixed comparison · Historical receipt and demo catalogue</p>
        )}
      <p>
        {matched.length} of {refs.length} items matched ·{" "}
        {full
          ? "Including all order fees"
          : "Partial subtotals only, before fees"}
      </p>
      {refs.map((r: Rec) => (
        <div className="row" key={r.item}>
          <span>
            {db.products[r.item].name}
            <br />
            {r.receipt != null
              ? "Receipt"
              : r.value
                ? "Demo reference"
                : "No benchmark"}
          </span>
          {r.value != null ? money(r.value) : "Unavailable"}
        </div>
      ))}
      <Price label="Conventional items" n={before} />
      <Price label="RIHLA matched items" n={now} />
      {full && <Price label="RIHLA fees" n={p.spend.Fulfilment} />}
      {full && (
        <>
          <Price
            label="Conventional with visits"
            n={before + p.spend.Experiences}
          />
          <Price label="RIHLA with visits" n={p.total} />
        </>
      )}
      {!!matched.length && (
        <b>
          {diff === 0
            ? "Same cost"
            : money(Math.abs(diff)) +
              (diff > 0 ? " less with RIHLA" : " less conventionally")}
        </b>
      )}
      {p.baseline && (
        <p>
          Via city market · {(p.baseline.meters / 1000).toFixed(1)} km vs{" "}
          {(p.route.meters / 1000).toFixed(1)} km with RIHLA. Same visits.
          Conventional pickup has no service fee. Travel expenses excluded.{" "}
          Modeled elapsed time {p.baseline.minutes} vs {p.route.minutes} min.
        </p>
      )}
    </details>
  );
}
export function Impact({ items, db }: any) {
  const [group, by] = useState("name");
  const totals: Record<string, number> = {};
  for (const i of items.filter((i: Rec) => i.local)) {
    const key = group === "town" ? db.towns[i.town] : i[group];
    totals[key] = (totals[key] || 0) + i.qty * i.price;
  }
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  return (
    <section className="block">
      <small>Community participation</small>
      <h3>{money(sum)} locally sourced</h3>
      <p>
        {
          new Set(items.filter((i: Rec) => i.local).map((i: Rec) => i.vendor))
            .size
        }{" "}
        independent businesses ·{" "}
        {
          new Set(items.filter((i: Rec) => i.local).map((i: Rec) => i.town))
            .size
        }{" "}
        supplier communities
      </p>
      <div className="choices">
        {Object.entries({
          name: "Business",
          kind: "Category",
          town: "Community",
        }).map(([k, title]) => (
          <button key={k} aria-pressed={group === k} onClick={() => by(k)}>
            {title}
          </button>
        ))}
      </div>
      {Object.entries(totals).map(([k, n]) => (
        <div key={k}>
          <Price label={k} n={n} />
          <div className="bar" style={{ width: (100 * n) / sum + "%" }} />
        </div>
      ))}
      <p className="hint">
        Independent supplier goods only. Gross spending excludes platform fees
        and experiences. It does not measure profit or net retention.
      </p>
    </section>
  );
}
