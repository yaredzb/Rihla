import { useState } from "react";
import { Plus, Minus } from "@phosphor-icons/react";
import { Picture, Heading, money, Rec, Line, api } from "./shared";
export function Market({ db, t, line, go, notify }: any) {
  const [kind, filter] = useState("All"),
    [search, setSearch] = useState(""),
    [ranks, setRanks] = useState<string[]>([]);
  const entries = Object.keys(db.products).filter(
    (k) =>
      (kind === "All" || db.products[k].category === kind) &&
      (!search ||
        ranks.includes(k) ||
        db.products[k].name.toLowerCase().includes(search.toLowerCase())),
  );
  return (
    <section className="wrap">
      <Heading over="Al Dhafra / Local sourcing" title="The market">
        <p className="lede">
          Every product a trip might need, with prices from local farms, family
          kitchens and the regional chain side by side. Add what you need, then
          continue to your trip to compare who can supply it.
        </p>
      </Heading>
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            setRanks(
              (await api("search", { text: search }))
                .flat()
                .map((x: Rec) => x.item),
            );
          } catch {
            notify("Try a product name");
          }
        }}
      >
        <input
          placeholder="Search local goods"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setRanks([]);
          }}
        />
        <button className="btn">Search</button>
      </form>
      <div className="tabs">
        {[
          "All",
          ...(db.categories || ["Groceries", "Dining", "Equipment"]).filter(
            (c: string) =>
              Object.values(db.products).some((p: any) => p.category === c),
          ),
        ].map((k) => (
          <button key={k} aria-pressed={kind === k} onClick={() => filter(k)}>
            {k}
          </button>
        ))}
      </div>
      {!entries.length && (
        <p>Try Search for similar items, or clear your filters.</p>
      )}
      <div className="grid">
        {entries.map((k) => {
          const p = db.products[k],
            l = t.lines.find((x: Line) => x.item === k);
          const vendors = db.vendors
            .filter((v: Rec) => v.prices[k] && v.stock[k] && v.capacity)
            .sort((a: Rec, b: Rec) => a.prices[k] - b.prices[k]);
          return (
            <article key={k}>
              <div className="image">
                <Picture id={p.pic} label={p.name} ar={p.ar} />
              </div>
              <small>
                {p.category} / {p.unit}
              </small>
              <h3>{p.name}</h3>
              <details>
                <summary>
                  {vendors.length
                    ? "From " +
                      money(vendors[0].prices[k]) +
                      " · Compare suppliers"
                    : "Sold out"}
                </summary>
                {vendors.map((v: Rec) => (
                  <button
                    className="row"
                    key={v.id}
                    onClick={() => {
                      line(k, l?.qty || 1, { vendor: v.id });
                      notify("Supplier selected");
                    }}
                  >
                    {v.name} · {money(v.prices[k])}
                  </button>
                ))}
              </details>
              {l ? (
                <div className="row">
                  <button
                    aria-label="Decrease"
                    onClick={() => line(k, l.qty - 1)}
                  >
                    <Minus />
                  </button>
                  <button onClick={() => go("Journey/check")}>
                    {l.qty} in basket
                  </button>
                  <button
                    aria-label="Increase"
                    onClick={() => line(k, l.qty + 1)}
                  >
                    <Plus />
                  </button>
                </div>
              ) : (
                <button
                  className="btn"
                  disabled={!vendors.length}
                  onClick={() => {
                    line(k, 1);
                    notify("Added to your basket");
                  }}
                >
                  Add to basket
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
