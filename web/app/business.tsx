import { useState } from "react";
import { Heading, Rec, money, Price } from "./shared";
import { Orders, done } from "./portals";
function Stock({ v, k, ctx }: any) {
  return (
    <form
      className="line"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        ctx.act(
          "vendor",
          {
            id: v.id,
            item: k,
            stock: d.get("stock"),
            price: Math.round(Number(d.get("price")) * 100),
          },
          () => ctx.notify("Inventory updated"),
        );
      }}
    >
      <b>{ctx.db.products[k].name}</b>
      <div className="fields">
        <label>
          Free stock
          <input
            type="number"
            name="stock"
            min={0}
            required
            defaultValue={v.stock[k]}
          />
        </label>
        <label>
          AED per pack
          <input
            type="number"
            name="price"
            step=".01"
            min=".01"
            required
            defaultValue={v.prices[k] / 100}
          />
        </label>
        <button className="btn">Save</button>
      </div>
    </form>
  );
}
export function Business(ctx: any) {
  const { db, act, notify, step } = ctx;
  const [key, pick] = useState(db.vendors[0].id),
    v = db.vendors.find((x: Rec) => x.id === key);
  const orders = db.orders.filter((o: Rec) => o.status[key]);
  const sales = orders.filter((o: Rec) => o.status[key] === "Completed");
  const amount = (o: Rec) =>
    o.plan.items
      .filter((i: Rec) => i.vendor === key)
      .reduce((a: number, i: Rec) => a + i.qty * i.price, 0);
  const total = (filter: (o: Rec) => boolean) =>
    sales.filter(filter).reduce((a: number, o: Rec) => a + amount(o), 0);
  return (
    <section className="wrap">
      <Heading
        over="Business / Demo portal"
        title={
          step === "catalogue"
            ? "Catalogue"
            : step === "sales"
              ? "Sales"
              : "Orders to prepare"
        }
      >
        <p>
          {step === "catalogue"
            ? "Keep stock and prices current. Visitors see changes straight away."
            : step === "sales"
              ? "What this business has sold through RIHLA."
              : "Orders from visitors and repeat buyers for this business."}
        </p>
      </Heading>
      <select
        aria-label="Select business"
        value={key}
        onChange={(e) => pick(e.target.value)}
      >
        {db.vendors.map((x: Rec) => (
          <option key={x.id} value={x.id}>
            {x.name} · {db.towns[x.town]} (
            {
              db.orders.filter(
                (o: Rec) => o.status[x.id] && o.status[x.id] !== "Completed",
              ).length
            }
            )
          </option>
        ))}
        <option value="host">Experience hosts</option>
      </select>
      <div className="narrow portal-body">
        {step === "catalogue" ? (
          v ? (
            <>
              <form
                className="fields"
                key={key + v.capacity + v.name}
                onSubmit={(e) => {
                  e.preventDefault();
                  act(
                    "vendor",
                    {
                      id: key,
                      ...Object.fromEntries(new FormData(e.currentTarget)),
                    },
                    () => notify("Profile saved"),
                  );
                }}
              >
                <label>
                  Business
                  <input name="name" required defaultValue={v.name} />
                </label>
                <label>
                  Free capacity
                  <input
                    type="number"
                    name="capacity"
                    min={0}
                    defaultValue={v.capacity}
                  />
                </label>
                <button className="btn">Update</button>
              </form>
              {Object.keys(v.stock).map((k) => (
                <Stock
                  key={key + k + v.stock[k] + v.prices[k]}
                  ctx={ctx}
                  v={v}
                  k={k}
                />
              ))}
            </>
          ) : (
            <p>
              Experience hosts offer visits, so they have no stock. Choose a
              goods supplier above to manage a catalogue.
            </p>
          )
        ) : step === "sales" ? (
          v ? (
            <>
              <Price label="Completed gross sales" n={total(() => true)} />
              <Price label="Recurring orders" n={total((o) => !!o.schedule)} />
              <Price
                label="December & January"
                n={total((o) =>
                  [0, 11].includes(new Date(o.created * 1000).getMonth()),
                )}
              />
              <Price
                label="Other months"
                n={total(
                  (o) =>
                    ![0, 11].includes(new Date(o.created * 1000).getMonth()),
                )}
              />
              <p className="hint">
                Network requests for unavailable products · Enquiries only
              </p>
              {Object.keys(db.unmet).map((k) => (
                <div key={k}>
                  {db.products[k].name} · {db.unmet[k]} requests
                </div>
              ))}
              {!Object.keys(db.unmet).length && "No shortages reported."}
            </>
          ) : (
            <>
              <Price
                label="Completed bookings"
                n={sales.reduce(
                  (n: number, o: Rec) => n + o.plan.spend.Experiences,
                  0,
                )}
              />
              <p>Demo commission · 10% on completed bookings</p>
              <Price
                label="Commission"
                n={sales.reduce(
                  (n: number, o: Rec) =>
                    n + Math.round(o.plan.spend.Experiences * 0.1),
                  0,
                )}
              />
            </>
          )
        ) : (
          <Orders ctx={ctx} vendor={key} orders={orders} />
        )}
      </div>
    </section>
  );
}
