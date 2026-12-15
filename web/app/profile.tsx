import { useState } from "react";
import {
  CompassRose,
  MapPin,
  PencilSimple,
  Users,
  SlidersHorizontal,
  Storefront,
  PersonSimpleWalk,
  BookmarkSimple,
  ArrowUpRight,
  ArrowRight,
  Receipt,
  HandHeart,
} from "@phosphor-icons/react";
import { Orders, done } from "./portals";
import { Impact } from "./impact";
import { empty, Picture, Rec, money } from "./shared";
import ProfileEditor from "./profile-editor";
import { presets } from "./planner";

function Places({ ctx, all = false }: { ctx: any; all?: boolean }) {
  const { db, t, saved, save, patch, go, notify } = ctx;
  const ids: string[] = saved.length
    ? [...saved].reverse()
    : ["coast", "fort", "farm", "dunes"];
  return (
    <div className="profile-places">
      {ids.slice(0, all ? ids.length : 2).map((k) => {
        const x = db.places[k],
          kept = saved.includes(k),
          added = t.stops.includes(k);
        return (
          <article key={k}>
            <div className="place-frame">
              <Picture id={x.pic} label={x.name} ar={x.ar} />
              <button
                aria-label={(kept ? "Unsave " : "Save ") + x.name}
                aria-pressed={kept}
                onClick={() => {
                  save(
                    kept
                      ? saved.filter((id: string) => id !== k)
                      : [...saved, k],
                  );
                  notify(
                    kept
                      ? "Removed from saved places"
                      : "Saved to your profile",
                  );
                }}
              >
                <BookmarkSimple weight={kept ? "fill" : "regular"} />
              </button>
            </div>
            <small>
              {x.kind} / {x.minutes} min
            </small>
            <h3>{x.name}</h3>
            <button
              className="link"
              onClick={() => {
                if (!added) patch({ stops: [...t.stops, k] });
                go("Journey");
              }}
            >
              {added ? "View in journey" : "Add to journey"}
              <ArrowUpRight />
            </button>
          </article>
        );
      })}
    </div>
  );
}

function Preferences({ prefs, db, edit }: any) {
  const mode = Object.entries(presets).find(
    ([, w]) => String(prefs.weights) === String(w),
  )?.[0];
  return (
    <aside className="preferences">
      <div className="profile-title">
        <h2>Travel preferences</h2>
        <button aria-label="Edit travel preferences" onClick={edit}>
          <PencilSimple />
        </button>
      </div>
      <dl>
        {[
          [MapPin, "Starting point", db.towns[prefs.origin]],
          [
            Users,
            "Travel party",
            prefs.people + " traveller" + (prefs.people === 1 ? "" : "s"),
          ],
          [SlidersHorizontal, "Priority", mode],
          [
            Storefront,
            "Suppliers",
            prefs.localOnly ? "Independent only" : "All suppliers",
          ],
          [
            PersonSimpleWalk,
            "Access",
            prefs.accessible ? "Step-free only" : "All visits",
          ],
        ].map(([Icon, label, value]) => (
          <div key={label}>
            <dt>
              <Icon size={21} />
              {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

export default function Profile(ctx: any) {
  const { db, t, name, defaults, saved, go } = ctx;
  const [editing, edit] = useState(false);
  const [section, show] = useState("Overview");
  const prefs = { ...empty, ...defaults };
  const orders: Rec[] = db.orders.filter((o: Rec) => !o.trip.delivery);
  const completed = orders.filter(done);
  const active = orders.filter((o) => !done(o));
  const items = completed.flatMap((o) => o.plan.items);
  const local = items.reduce((n, i) => n + (i.local ? i.price * i.qty : 0), 0);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s: string) => Array.from(s)[0])
    .join("")
    .toUpperCase();
  const overview = section === "Overview";
  const hasDraft = !!(
    t.lines.length ||
    t.stops.length ||
    t.budget ||
    t.days > 1 ||
    t.end !== empty.end
  );
  return (
    <section className="profile">
      <div className="profile-cover">
        <span>
          <MapPin size={17} />
          Liwa Oasis, Al Dhafra
        </span>
      </div>
      <div className="profile-inner">
        <div className="identity">
          <div className="monogram" aria-hidden="true">
            {initials || <CompassRose weight="thin" />}
          </div>
          <div className="profile-name">
            <h1>{name || "Guest traveller"}</h1>
            <span>
              <MapPin size={17} />
              {db.towns[prefs.origin]}, UAE
            </span>
          </div>
          <button className="edit-profile" onClick={() => edit(true)}>
            <PencilSimple />
            Edit profile
          </button>
        </div>
        <div className="profile-nav" aria-label="Profile sections" role="group">
          {["Overview", "Saved places", "Orders", "Local impact"].map(
            (label) => (
              <button
                key={label}
                aria-pressed={section === label}
                onClick={() => show(label)}
              >
                {label}
              </button>
            ),
          )}
        </div>
        {overview && (
          <div className="profile-overview">
            <div>
              {active.length > 0 && (
                <div className="active-order">
                  <small>Latest order · {active[0].id.slice(0, 7)}</small>
                  <div className="profile-title">
                    <h2>Order confirmed</h2>
                    <button className="link" onClick={() => show("Orders")}>
                      Track order <ArrowRight />
                    </button>
                  </div>
                  <p>
                    {db.towns[active[0].trip.end]} ·{" "}
                    {money(active[0].plan.total)} ·{" "}
                    {
                      Object.values(active[0].status).filter(
                        (s) => s === "Completed",
                      ).length
                    }{" "}
                    of {Object.keys(active[0].status).length} complete
                  </p>
                </div>
              )}
              {hasDraft && (
                <button className="resume" onClick={() => go("Journey")}>
                  <div>
                    <small>Current journey</small>
                    <h3>
                      {db.towns[t.origin]} to {db.towns[t.end]}
                    </h3>
                    {t.people} travelling · {t.stops.length} stops ·{" "}
                    {t.lines.length} products
                  </div>
                  <ArrowRight />
                </button>
              )}
              <div className="profile-title">
                <h2>{saved.length ? "Saved places" : "Places to save"}</h2>
                <button
                  className="link"
                  onClick={() =>
                    saved.length ? show("Saved places") : go("Explore")
                  }
                >
                  {saved.length ? "View all" : "Explore all"}
                  <ArrowUpRight />
                </button>
              </div>
              <Places ctx={ctx} />
            </div>
            <div>
              <Preferences db={db} prefs={prefs} edit={() => edit(true)} />
              <button
                className="profile-impact"
                onClick={() => show("Local impact")}
              >
                <HandHeart size={30} />
                <div>
                  {completed.length
                    ? money(local) + " spent locally"
                    : "Your local impact"}
                  <span>
                    {completed.length
                      ? "See where your money went"
                      : "See how local spending is counted"}
                  </span>
                </div>
                <ArrowRight />
              </button>
            </div>
          </div>
        )}
        {section === "Saved places" && (
          <>
            <div className="profile-title">
              <h2>
                {saved.length ? "Saved places" : "Choose your first places"}
              </h2>
              <button className="link" onClick={() => go("Explore")}>
                Explore all
              </button>
            </div>
            <Places ctx={ctx} all />
          </>
        )}
        {section === "Orders" && (
          <div className="history">
            <h2>Order history</h2>
            {orders.length ? (
              <Orders ctx={ctx} orders={orders} />
            ) : (
              <div className="profile-empty">
                <Receipt />
                <h3>Your first order starts in Market</h3>
                <p>
                  Choose your supplies, then review pickup options in Journey.
                  You can track each supplier here after checkout.
                </p>
                <button className="btn" onClick={() => go("Market")}>
                  Visit the market
                </button>
              </div>
            )}
          </div>
        )}
        {section === "Local impact" && (
          <div className="history">
            <h2>Local impact</h2>
            {completed.length ? (
              <Impact db={db} items={items} />
            ) : (
              <div className="profile-empty">
                <HandHeart />
                <h3>Where your spending goes</h3>
                <p>
                  Once an order is complete, you’ll see purchases from
                  independent suppliers by business, category and community.
                  Visits and service fees are excluded.
                </p>
                <button className="btn" onClick={() => go("Journey")}>
                  Plan a journey
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {editing && <ProfileEditor ctx={ctx} close={() => edit(false)} />}
    </section>
  );
}
