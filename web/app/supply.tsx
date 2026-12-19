import { Heading, Rec, money } from "./shared";
import { Orders, done } from "./portals";
import Planner from "./planner";
import { Impact } from "./impact";
export function Supply(ctx: any) {
  const { db, t, act, notify, patch, go, step } = ctx;
  const orders = db.orders.filter((o: Rec) => o.trip.delivery);
  const finished = orders.filter(done);
  if (step === "repeat")
    return (
      <section className="wrap">
        <Heading over="Supply / Demo portal" title="Repeat orders">
          <p>
            Order the same list on a schedule. Each cycle uses the stock and
            prices of that day.
          </p>
        </Heading>
        <div className="columns">
          <div>
            <h2>Your list</h2>
            {t.lines.length ? (
              <>
                {t.lines.map((l: Rec) => (
                  <p key={l.item}>
                    {l.qty} × {db.products[l.item].name}
                  </p>
                ))}
                <p>
                  Delivered to {db.towns[t.end]} ·{" "}
                  {t.budget ? money(t.budget) + " limit" : "No limit"}
                </p>
              </>
            ) : (
              <p>Your list is empty. Add products before scheduling it.</p>
            )}
            <button className="link" onClick={() => go("Supply")}>
              {t.lines.length ? "Change this list" : "Add products"}
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                act(
                  "schedule",
                  {
                    trip: t,
                    start: d.get("start"),
                    interval: Number(d.get("interval")),
                    window: d.get("window"),
                    auto: d.has("auto"),
                  },
                  () => notify("Repeat order saved"),
                );
              }}
            >
              <div className="fields">
                <label>
                  First delivery
                  <input
                    name="start"
                    type="date"
                    required
                    min={db.today}
                    defaultValue={db.today}
                  />
                </label>
                <label>
                  Frequency
                  <select name="interval" defaultValue="7">
                    <option value="1">Daily</option>
                    <option value="7">Weekly</option>
                    <option value="14">Fortnightly</option>
                  </select>
                </label>
                <label>
                  Requested window
                  <select name="window">
                    <option>08:00 to 10:00</option>
                    <option>12:00 to 14:00</option>
                  </select>
                </label>
              </div>
              <label>
                <input type="checkbox" name="auto" /> Authorize automatic demo
                orders within my limits
              </label>
              <button disabled={!t.lines.length} className="btn">
                Schedule this list
              </button>
            </form>
          </div>
          <div>
            <h2>Scheduled</h2>
            {!db.schedules.length && <p>No repeat orders yet.</p>}
            {db.schedules.map((s: Rec) => {
              const run = (action: string) =>
                act("cycle", { id: s.id, next: s.next, action });
              return (
                <div className="block" key={s.id}>
                  <small>
                    {s.auto ? "Automatic" : "Manual"} · Every {s.interval} days
                  </small>
                  <h3>
                    {db.towns[s.trip.end]} · {s.next}
                  </h3>
                  <p>
                    {s.window} ·{" "}
                    {s.trip.budget
                      ? money(s.trip.budget) + " limit"
                      : "No limit"}
                  </p>
                  {s.trip.lines.map((l: Rec) => (
                    <p key={l.item}>
                      {l.qty} × {db.products[l.item].name}
                    </p>
                  ))}
                  {s.review && (
                    <>
                      <p>
                        {s.review.error ||
                          "Awaiting approval · " + money(s.review.total)}
                      </p>
                      {s.review.items?.map((i: Rec) => (
                        <div key={i.item + i.vendor}>
                          {i.name} · {i.qty} × {db.products[i.item].name}
                        </div>
                      ))}
                      {!s.review.error && !s.paused && (
                        <button className="btn" onClick={() => run("approve")}>
                          Approve quote
                        </button>
                      )}
                    </>
                  )}
                  {orders.some((o: Rec) => o.schedule === s.id) && (
                    <p>
                      Order placed.{" "}
                      <button
                        className="link"
                        onClick={() => go("Supply/deliveries")}
                      >
                        See deliveries
                      </button>
                    </p>
                  )}
                  <div className="actions">
                    <button className="link" onClick={() => run("toggle")}>
                      {s.paused ? "Resume" : "Pause"}
                    </button>
                    {!s.paused && s.next <= db.today && (
                      <button className="link" onClick={() => run("skip")}>
                        Skip this cycle
                      </button>
                    )}
                    <button
                      className="link"
                      onClick={() => {
                        patch(s.trip);
                        go("Supply");
                      }}
                    >
                      Review current options
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  if (step === "deliveries")
    return (
      <section className="wrap narrow">
        <Heading over="Supply / Demo portal" title="Deliveries">
          <p>Every order placed here, with the status of each supplier.</p>
        </Heading>
        <Orders ctx={ctx} orders={orders} />
      </section>
    );
  if (step === "impact")
    return (
      <section className="wrap narrow">
        <Heading over="Supply / Demo portal" title="Local impact">
          <p>
            {finished.length} of {orders.length}{" "}
            {orders.length === 1 ? "order" : "orders"} completed. Only completed
            orders count here.
          </p>
        </Heading>
        <Impact db={db} items={finished.flatMap((o: Rec) => o.plan.items)} />
      </section>
    );
  return (
    <>
      <section className="wrap supply">
        <Heading over="Supply / Demo portal" title="New order">
          <p>
            For hotels, camps and other businesses. Choose products and a
            delivery town, then compare quotes from suppliers.
          </p>
          <button
            className="link"
            disabled={!t.lines.length}
            onClick={() => go("Supply/repeat")}
          >
            Make this a repeat order
          </button>
        </Heading>
      </section>
      <Planner {...ctx} />
    </>
  );
}
