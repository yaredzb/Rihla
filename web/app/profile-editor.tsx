import { useEffect, useRef, useState } from "react";
import { X } from "@phosphor-icons/react";
import { presets } from "./planner";
import { empty } from "./shared";

export default function ProfileEditor({
  ctx,
  close,
}: {
  ctx: any;
  close: () => void;
}) {
  const { db, t, patch, name, setName, defaults, setDefaults, notify } = ctx;
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, update] = useState({ ...empty, ...defaults });
  const [apply, setApply] = useState(
    !t.lines.length &&
      !t.stops.length &&
      t.people === draft.people &&
      t.origin === draft.origin &&
      String(t.weights) === String(draft.weights) &&
      t.localOnly === draft.localOnly &&
      t.accessible === draft.accessible,
  );
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="profile-editor"
      ref={dialog}
      aria-labelledby="edit-title"
      onCancel={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const title = String(
            new FormData(e.currentTarget).get("name") || "",
          ).trim();
          const { origin, people, weights, accessible, localOnly } = draft;
          const prefs = { origin, people, weights, accessible, localOnly };
          setName(title);
          setDefaults(prefs);
          if (apply) patch(prefs);
          close();
          notify(
            apply ? "Profile and trip updated" : "Profile saved on this device",
          );
        }}
      >
        <div className="row">
          <h2 id="edit-title">Edit profile</h2>
          <button type="button" aria-label="Close editor" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          Display name
          <input
            type="text"
            name="name"
            autoComplete="nickname"
            maxLength={40}
            placeholder="Guest traveller"
            defaultValue={name}
          />
        </label>
        <small>Travel preferences</small>
        <div className="fields">
          <label>
            Starting point
            <select
              value={draft.origin}
              onChange={(e) =>
                update({ ...draft, origin: Number(e.target.value) })
              }
            >
              {db.towns.slice(0, 5).map((town: string, i: number) => (
                <option key={town} value={i}>
                  {town}
                </option>
              ))}
            </select>
          </label>
          <label>
            Travellers
            <input
              type="number"
              required
              min="1"
              max="60"
              value={draft.people || ""}
              onChange={(e) =>
                update({ ...draft, people: Number(e.target.value) })
              }
            />
          </label>
        </div>
        <label>
          Planning priority
          <select
            value={String(draft.weights)}
            onChange={(e) =>
              update({
                ...draft,
                weights: e.target.value.split(",").map(Number),
              })
            }
          >
            {Object.entries(presets).map(([label, w]) => (
              <option key={label} value={String(w)}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={draft.accessible}
            onChange={(e) => update({ ...draft, accessible: e.target.checked })}
          />
          Step-free visits only
        </label>
        <label>
          <input
            type="checkbox"
            checked={draft.localOnly}
            onChange={(e) => update({ ...draft, localOnly: e.target.checked })}
          />
          Independent local suppliers only
        </label>
        <div className="editor-foot">
          <label>
            <input
              type="checkbox"
              checked={apply}
              onChange={(e) => setApply(e.target.checked)}
            />
            Apply preferences to my current journey
          </label>
          <p>
            Defaults are saved in this browser and used when you reset your
            trip. Confirmed orders stay unchanged.
          </p>
          <button className="btn wide">Save changes</button>
        </div>
      </form>
    </dialog>
  );
}
