import { Heading, Rec, money, Price } from "./shared";
import { Orders, done } from "./portals";
import Planner from "./planner";
import { Impact } from "./impact";
export function Supply(ctx: any) {
  const { db, t, act, notify, patch } = ctx;
  const orders = db.orders.filter((o: Rec) => o.trip.delivery);
  return (
    <>
      <section className="wrap supply">
        <Heading over="Commercial / Demo portal" title="Supply desk">
          <p>
            Set your quantities and delivery town. Each cycle uses current stock
            and pricing. Only exact catalogue items are ordered.
          </p>
        </Heading>
      </section>
      <Planner {...ctx} />
      <section className="wrap columns">
        <div>
          <h2 id="Schedule">Recurring orders</h2>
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
                () => notify("Schedule saved"),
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
              Schedule current list
            </button>
          </form>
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
                  {s.trip.budget ? money(s.trip.budget) + " limit" : "No limit"}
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
                      window.scrollTo(0, 0);
                    }}
                  >
                    Review current options
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div>
          <h2 id="Deliveries">Deliveries</h2>
          <Orders ctx={ctx} orders={orders} />
          <div id="Impact" />
          <Impact
            db={db}
            items={orders.filter(done).flatMap((o: Rec) => o.plan.items)}
          />
        </div>
      </section>
    </>
  );
}
