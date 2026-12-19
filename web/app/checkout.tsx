import { useState, useEffect } from "react";
import { Rec, Price } from "./shared";
export function Checkout({ hold, act, setHold, go, db, confirmed }: any) {
  const [now, tick] = useState(Date.now()),
    [pending, set] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.ceil(hold.expires - now / 1000),
    p = hold.plan;
  async function finish(confirm: boolean) {
    if (left <= 0) {
      setHold(null);
      return;
    }
    set(true);
    await act("finish", { id: hold.id, confirm }, () => {
      setHold(null);
      if (!confirm) return;
      if (hold.trip.delivery) go("Supply/deliveries");
      else confirmed(hold.id);
    });
    set(false);
  }
  return (
    <div className="veil">
      <section role="dialog" className="dialog">
        <small>Demo checkout · No payment</small>
        <h2>Confirm order</h2>
        <p>
          {left > 0
            ? "Reserved for " +
              Math.floor(left / 60) +
              ":" +
              String(left % 60).padStart(2, "0")
            : "Reservation expired. Your draft is saved."}
        </p>
        {p.items.map((x: Rec) => (
          <Price
            key={x.vendor + x.item}
            label={
              x.qty +
              " × " +
              db.products[x.item].name +
              " · " +
              db.towns[x.pickup]
            }
            n={x.qty * x.price}
          />
        ))}
        <Price
          label="Visits & fees"
          n={p.spend.Experiences + p.spend.Fulfilment}
        />
        <Price label="Total" n={p.total} />
        {left > 0 && (
          <button
            className="btn"
            disabled={pending}
            onClick={() => finish(true)}
          >
            Confirm demo order
          </button>
        )}
        <button
          className="row"
          disabled={pending}
          onClick={() => finish(false)}
        >
          Return to draft
        </button>
      </section>
    </div>
  );
}
