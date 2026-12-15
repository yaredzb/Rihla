import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  MapTrifold,
  Paperclip,
  Bookmark,
} from "@phosphor-icons/react";
import { Picture, list, money, Rec, sample } from "./shared";
import HowItWorks from "./intro";
import Atlas from "./atlas";
import {
  Glance,
  Landscapes,
  Season,
  Makers,
  Journeys,
  PlaceSheet,
} from "./region";
export function Explore(ctx: any) {
  const { db, go, t, patch, saved, save, notify } = ctx;
  const [slide, show] = useState(0),
    [kind, filter] = useState("All"),
    [map, toggle] = useState(false),
    [area, setArea] = useState(""),
    [detail, open] = useState<Rec>();
  const all = list(db.places),
    slides = all.slice(0, 5),
    p = slides[slide];
  const items = all.filter(
    (x) => (kind === "All" || x.kind === kind) && (!area || x.region === area),
  );
  function pickArea(r: string) {
    setArea(r);
    filter("All");
    document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" });
  }
  function add(id: string) {
    const has = t.stops.includes(id);
    patch({
      stops: has ? t.stops.filter((k: string) => k !== id) : [...t.stops, id],
    });
    notify(has ? "Stop removed" : "Added to your journey");
  }
  return (
    <>
      <section className={"hero " + (slide ? "dark" : "")}>
        <Picture key={slide} id={p.pic} label={p.name} />
        <div className="caption pitch">
          <small>RIHLA · Al Dhafra journey planner</small>
          <h1>
            Plan the trip.
            <br />
            Shop from the people who live there.
          </h1>
          <p>
            Tell RIHLA where you’re going in Abu Dhabi’s western region and what
            you need. It plans your route and sources your supplies from local
            farms and family businesses, within your budget.
          </p>
          <button className="place" onClick={() => open(p)}>
            <span>0{slide + 1}</span> {p.name} · {p.subtitle}
          </button>
        </div>
        <div className="slider">
          <div className="track">
            {slides.map((x, i) => (
              <button
                key={i}
                onClick={() => show(i)}
                aria-label={x.name}
                className={i === slide ? "on" : ""}
              />
            ))}
          </div>
          <button
            aria-label="Previous destination"
            onClick={() => show((slide + 4) % 5)}
          >
            <ArrowLeft />
          </button>
          <button
            aria-label="Next destination"
            onClick={() => show((slide + 1) % 5)}
          >
            <ArrowRight />
          </button>
        </div>
      </section>
      <div className="actionbar">
        <button className="btn ice" onClick={() => go("Journey")}>
          <Compass />
          Plan my journey
        </button>
        <button onClick={() => go("Journey", true)}>
          <Paperclip />
          Upload a list
        </button>
        <button
          className="desktop"
          onClick={() => {
            toggle(true);
            document.getElementById("discover")?.scrollIntoView();
          }}
        >
          <MapTrifold />
          View regional map
        </button>
      </div>
      <HowItWorks
        demo={() => {
          patch(sample());
          go("Journey");
          notify("Sample trip loaded: a family of five visiting Liwa");
        }}
        go={go}
      />
      <Glance />
      <Landscapes db={db} pick={pickArea} />
      <Season db={db} open={open} go={go} />
      <section className="wrap" id="discover">
        <div className="row">
          <h2>Discover Al Dhafra</h2>
          <button className="link" onClick={() => toggle(!map)}>
            <MapTrifold />
            {map ? "View grid" : "Map view"}
          </button>
        </div>
        {area && (
          <p className="area-chip">
            Showing the {area}
            <button className="link" onClick={() => setArea("")}>
              Show all landscapes
            </button>
          </p>
        )}
        <div className="tabs">
          {["All", "Coast", "Desert", "Heritage", "Farms", "Food"].map((k) => (
            <button key={k} aria-pressed={kind === k} onClick={() => filter(k)}>
              {k}
            </button>
          ))}
        </div>
        {map && (
          <Atlas
            db={db}
            nodes={items.map((x) => x.town)}
            onPick={(n: number) => open(items.find((x) => x.town === n))}
            discovery
          />
        )}
        <div className="grid">
          {items.map((x) => (
            <article key={x.id}>
              <button
                className="image"
                onClick={() => open(x)}
                aria-label={"Discover " + x.name}
              >
                <Picture id={x.pic} label={x.name} ar={x.ar} />
              </button>
              <div className="row">
                <small>
                  {x.kind} / {x.minutes} min
                </small>
                <button
                  aria-label={"Save " + x.name}
                  onClick={() =>
                    save(
                      saved.includes(x.id)
                        ? saved.filter((id: string) => id !== x.id)
                        : [...saved, x.id],
                    )
                  }
                >
                  <Bookmark
                    weight={saved.includes(x.id) ? "fill" : "regular"}
                  />
                </button>
              </div>
              <button onClick={() => open(x)} className="card-title">
                <h3>{x.name}</h3>
                <span className="ar" lang="ar">
                  {x.ar}
                </span>
              </button>
              <div className="row">
                <span>
                  {x.price ? money(x.price) + " / guest" : "Free entry"}
                </span>
                <button className="link" onClick={() => add(x.id)}>
                  {t.stops.includes(x.id) ? "Remove" : "+ Add stop"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <Journeys {...ctx} />
      <Makers db={db} go={go} />
      {detail && (
        <PlaceSheet
          key={detail.id}
          db={db}
          place={detail}
          has={t.stops.includes(detail.id)}
          open={open}
          add={(id: string) => {
            add(id);
            open(undefined);
          }}
          close={() => open(undefined)}
        />
      )}
    </>
  );
}
