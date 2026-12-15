import { useState } from "react";
import { api, Rec, sample, money } from "./shared";
import { Paperclip } from "@phosphor-icons/react";
export default function Intake({ db, t, patch, notify, upload }: any) {
  const [text, set] = useState(""),
    [wait, busy] = useState(false),
    [data, review] = useState<Rec>(),
    [rows, change] = useState<Rec[]>([]);
  async function read(file?: File) {
    busy(true);
    try {
      let image = "",
        body = text;
      if (file) {
        if (file.size > 4800000) throw Error("Use a file under 4.8 MB.");
        if (file.type.startsWith("image/"))
          image = await new Promise<string>((ok, bad) => {
            const r = new FileReader();
            r.onload = () => ok(String(r.result));
            r.onerror = bad;
            r.readAsDataURL(file);
          });
        else body += "\n" + (await file.text());
      }
      const d = await api("extract", { text: body, image });
      review(d);
      change(
        d.items.map((x: Rec, i: number) => {
          const k = d.suggestions[i][0].item;
          const packs = d.suggestions[i][0].packs;
          return {
            ...x,
            item: k,
            qty: packs || x.quantity || 1,
            checked: false,
            price: packs ? (x.receipt_total_aed ?? "") : "",
          };
        }),
      );
    } catch (e: any) {
      notify(e.message);
    } finally {
      busy(false);
    }
  }
  function accept() {
    if (!data) return;
    const lines = [...t.lines];
    for (const x of rows.filter((r) => r.checked)) {
      if (
        !Number.isInteger(x.qty) ||
        x.qty < 1 ||
        x.qty > 500 ||
        Number(x.price) < 0
      ) {
        notify("Check pack counts and receipt prices.");
        return;
      }
      const i = lines.findIndex((l) => l.item === x.item);
      const l = {
        item: x.item,
        qty: Math.min(500, Math.max(1, Math.round(x.qty))),
        receipt: x.price !== "" ? Math.round(x.price * 100) : null,
      };
      if (i < 0) lines.push(l);
      else lines[i] = { ...lines[i], ...l };
    }
    const origin = db.towns.indexOf(data.origin),
      end = db.towns.indexOf(data.destination);
    patch({
      lines,
      days: data.days || t.days,
      people: data.people || t.people,
      budget: data.budget_aed ? data.budget_aed * 100 : t.budget,
      accessible: data.step_free ?? t.accessible,
      origin: origin >= 0 && origin <= 4 ? origin : t.origin,
      end: end >= 1 && end <= 5 ? end : t.end,
      stops: Array.from(
        new Set([
          ...t.stops,
          ...data.stops.filter((id: string) => db.places[id]),
        ]),
      ),
    });
    review(undefined);
    set("");
    notify("Draft updated. Check your details and limits.");
  }
  return (
    <div className="intake">
      <h3>{upload ? "Upload a list or receipt" : "Tell us about your trip"}</h3>
      {upload && (
        <p>
          Choose a text list, CSV or photo below. Add trip details if you like.
        </p>
      )}
      <textarea
        aria-label="Trip description"
        rows={3}
        placeholder={
          "Family of five visiting Liwa for three days, AED 1500\n2 kg dates, 1 tent, 3 packs water"
        }
        value={text}
        onChange={(e) => set(e.target.value)}
      />
      <div className="actions">
        <button
          className="btn"
          disabled={wait || !text.trim()}
          onClick={() => read()}
        >
          {wait ? "Reading…" : "Read my request"}
        </button>
        <label className="file">
          <Paperclip size={21} />
          Upload a list
          <input
            type="file"
            disabled={wait}
            accept=".txt,.csv,.png,.jpeg,.jpg,.webp"
            onChange={(e) => {
              if (e.target.files?.[0]) read(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
        <button
          className="link"
          onClick={() => {
            patch(sample());
            review(undefined);
          }}
        >
          Load sample trip
        </button>
      </div>
      <p className="hint">
        {db.online
          ? `Text and photos are sent to ${db.ai || "the AI service"} for review. Remove personal details.`
          : "Local mode · Text lists and manual entry. Photos require an AI key."}
      </p>
      {data && (
        <div className="review">
          <h3>Check suggestions</h3>
          <p>
            {[
              data.origin,
              data.destination,
              data.days && data.days + " days",
              data.people && data.people + " people",
              data.budget_aed && money(data.budget_aed * 100),
              ...data.stops,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>{[...data.clarify, ...data.preferences].join(" · ")}</p>
          <div className="choices">
            {Object.values(db.places)
              .filter((x: any) => data.interests.includes(x.kind))
              .map((x: any) => (
                <button
                  key={x.id}
                  aria-pressed={data.stops.includes(x.id)}
                  onClick={() =>
                    review({
                      ...data,
                      stops: data.stops.includes(x.id)
                        ? data.stops.filter((k: string) => k !== x.id)
                        : [...data.stops, x.id],
                    })
                  }
                >
                  {x.name} · {money(x.price)} per guest
                </button>
              ))}
          </div>
          <p>
            Tick matches to replace quantities. Convert units to the pack shown.
            Enter receipt totals for those packs only. Apply other preferences
            manually.
          </p>
          {rows.map((x, i) => {
            const edit = (p: Rec) =>
              change(rows.map((r, j) => (i === j ? { ...r, ...p } : r)));
            return (
              <div key={i} className="line">
                <label>
                  <input
                    type="checkbox"
                    checked={x.checked}
                    onChange={(e) => edit({ checked: e.target.checked })}
                  />{" "}
                  {x.evidence || x.name}
                </label>
                <div className="fields">
                  <label>
                    Match
                    <select
                      value={x.item}
                      onChange={(e) =>
                        edit({ item: e.target.value, price: "" })
                      }
                    >
                      {Object.keys(db.products).map((k) => (
                        <option key={k} value={k}>
                          {db.products[k].name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Qty · {db.products[x.item].unit}
                    <input
                      type="number"
                      min={1}
                      value={x.qty}
                      onChange={(e) =>
                        edit({ qty: +e.target.value, price: "" })
                      }
                    />
                  </label>
                  <label>
                    Receipt AED
                    <input
                      type="number"
                      min={0}
                      value={x.price}
                      onChange={(e) => edit({ price: e.target.value })}
                    />
                  </label>
                </div>
              </div>
            );
          })}
          <button className="btn" onClick={accept}>
            Apply reviewed details
          </button>{" "}
          <button onClick={() => review(undefined)}>Discard</button>
        </div>
      )}
    </div>
  );
}
