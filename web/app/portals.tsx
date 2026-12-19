import { Rec, Price } from "./shared";
import { photos } from "./photos";

export const done = (o: Rec) =>
  Object.values(o.status).every((s) => s === "Completed");
export function Orders({ ctx, orders, vendor }: any) {
  const { act, db, go, patch } = ctx;
  if (!orders.length) return <p>No orders yet.</p>;
  return orders.map((o: Rec) => {
    const items = o.plan.items.filter(
      (i: Rec) => !vendor || vendor === i.vendor,
    );
    return (
      <div key={o.id} className="block">
        <small>
          {o.trip.delivery ? "Supply" : "Journey"} / {o.id.slice(0, 7)} ·{" "}
          {new Date(o.created * 1000).toLocaleDateString()}
        </small>
        <h3>
          {vendor
            ? o.status[vendor]
            : done(o)
              ? "Completed"
              : "Order confirmed"}
        </h3>
        {o.due && (
          <p>
            {o.due} · {o.window}
          </p>
        )}
        {items.map((i: Rec) => (
          <div key={i.item + i.vendor} className="line">
            <Price
              label={i.qty + " × " + db.products[i.item].name}
              n={i.qty * i.price}
            />
            {i.name} · {db.towns[i.pickup]} · {o.status[i.vendor]}
          </div>
        ))}
        {(!vendor || vendor === "host") && o.trip.stops.length > 0 && (
          <p>
            {o.trip.stops.map((k: string) => db.places[k].name).join(", ")} ·{" "}
            {o.status.host}
          </p>
        )}
        {!vendor && (
          <>
            <Price label="Total with fees" n={o.plan.total} />
            <button
              className="link"
              onClick={() => {
                ctx.setReading(null);
                patch(o.trip);
                go(o.trip.delivery ? "Supply" : "Journey/check");
              }}
            >
              Repeat with current prices
            </button>
          </>
        )}
        {vendor && o.status[vendor] !== "Completed" && (
          <button
            className="btn"
            onClick={() => act("advance", { id: o.id, vendor })}
          >
            Mark{" "}
            {o.status[vendor] === "Received"
              ? "preparing"
              : o.status[vendor] === "Preparing"
                ? "ready"
                : "completed"}
          </button>
        )}
      </div>
    );
  });
}
export function Legal({ tab }: any) {
  return (
    <section className="wrap">
      <h1>{tab === "Privacy" ? "Privacy policy" : "Terms of service"}</h1>
      <p>
        {tab === "Privacy"
          ? "This demo stores profile details, drafts and saved places in your browser and inventory, reported shortages, orders and schedules in a shared local database. With an API key, submitted descriptions and images are processed by the configured AI service (Google Gemini or OpenAI). Explanations send plan details. Remove personal information before uploading. A shared trip link contains the trip itself, including its budget, and is not saved by RIHLA. Opening a Google map or directions contacts Google. Raw uploads are not saved in the app database. Clear site data and reset the local database to remove records."
          : "This local demonstration uses fictional suppliers, prices, visits and stock. Confirmations and schedules simulate orders without payment or fulfilment. Images are illustrative. Routes are modeled and unsuitable for navigation. Availability, accessibility and timing require independent confirmation before travel."}
      </p>
      {tab === "Terms" && (
        <>
          <h2 id="credits">Photo credits</h2>
          <p>
            These photographs come from Wikimedia Commons under Creative Commons
            licences and were resized and cropped. Other images are
            illustrations made for this demo.
          </p>
          <ul className="credits">
            {Object.values(photos).map((c) => (
              <li key={c.url}>
                <a href={c.url} target="_blank" rel="noreferrer">
                  {c.title}
                </a>
                {c.note ? " (" + c.note + ")" : ""} · {c.author} · {c.license}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
