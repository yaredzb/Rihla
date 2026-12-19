// Step 1: free text, a list or a photo becomes a draft trip. Clear matches are
// added at once and reviewed in the Check step; weak ones are asked about.
import { useState } from "react";
import { ArrowRight, Paperclip } from "@phosphor-icons/react";
import { api, Rec, Line } from "./shared";

// Below this similarity the closest product is usually wrong (charcoal → coffee).
const SURE = 0.42;

export default function Intake({ db, t, patch, notify, go, setReading }: any) {
  const [text, set] = useState(""),
    [wait, busy] = useState(false);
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
      apply(await api("extract", { text: body, image }));
    } catch (e: any) {
      notify(e.message);
    } finally {
      busy(false);
    }
  }
  function apply(data: Rec) {
    const lines: Line[] = [...t.lines];
    const wrote: Record<string, string> = {},
      amounts: string[] = [],
      unsure: Rec[] = [];
    data.items.forEach((x: Rec, i: number) => {
      const options = data.suggestions[i],
        best = options[0],
        said = x.evidence || x.name;
      // "1 tent" is a plain count, also when the unit just repeats the name.
      const unit = (x.unit || "").toLowerCase();
      const plain = x.name.toLowerCase().includes(unit);
      const counted = plain && x.quantity > 0 ? Math.ceil(x.quantity) : null;
      const qty = Math.min(500, best.packs || counted || 1);
      if (best.score < SURE || wrote[best.item]) {
        unsure.push({ said, qty, options: options.map((o: Rec) => o.item) });
        return;
      }
      wrote[best.item] = said;
      if (x.quantity && !best.packs && !counted) amounts.push(best.item);
      const line = {
        item: best.item,
        qty,
        receipt:
          best.packs && x.receipt_total_aed != null
            ? Math.round(x.receipt_total_aed * 100)
            : null,
      };
      const at = lines.findIndex((l) => l.item === line.item);
      if (at < 0) lines.push(line);
      else lines[at] = { ...lines[at], ...line };
    });
    const origin = db.towns.indexOf(data.origin),
      end = db.towns.indexOf(data.destination);
    const places = data.stops.filter((id: string) => db.places[id]);
    const found =
      data.items.length ||
      places.length ||
      data.interests.length ||
      data.days ||
      data.people ||
      data.budget_aed ||
      origin >= 0 ||
      end >= 1;
    if (!found) {
      notify("We couldn’t find trip details. Try a place, dates or items.");
      return;
    }
    const clamp = (n: number, top: number) => Math.min(top, Math.max(1, n));
    patch({
      lines,
      days: data.days ? clamp(data.days, 14) : t.days,
      people: data.people ? clamp(data.people, 60) : t.people,
      budget: data.budget_aed ? data.budget_aed * 100 : t.budget,
      accessible: data.step_free ?? t.accessible,
      origin: origin >= 0 && origin <= 4 ? origin : t.origin,
      end: end >= 1 && end <= 5 ? end : t.end,
      stops: Array.from(new Set([...t.stops, ...places])),
    });
    setReading({
      wrote,
      amounts,
      unsure,
      interests: data.interests,
      notes: [...data.clarify, ...data.preferences],
    });
    go("Journey/check");
  }
  return (
    <div className="intake">
      <label htmlFor="trip-text">
        <b>Where are you going, and what do you need?</b>
      </label>
      <textarea
        id="trip-text"
        aria-label="Trip description"
        rows={4}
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
          {wait ? "Reading your trip…" : "Continue"} {!wait && <ArrowRight />}
        </button>
        <label className="file">
          <Paperclip size={21} />
          Upload a list or photo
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
      </div>
      <p className="hint">
        {db.online
          ? `Text and photos are sent to ${db.ai || "the AI service"} to be read. Leave out personal details.`
          : "Local mode · Text lists only. Photos need an AI key."}
      </p>
    </div>
  );
}
