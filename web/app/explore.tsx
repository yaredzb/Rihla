import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  MapTrifold,
  Paperclip,
  Bookmark,
  X,
} from "@phosphor-icons/react";
import { Picture, list, money, Rec } from "./shared";
import Atlas from "./atlas";
export function Explore({ db, go, t, patch, saved, save, notify }: any) {
  const [slide, show] = useState(0),
    [kind, filter] = useState("All"),
    [map, toggle] = useState(false),
    [detail, open] = useState<Rec>();
  const all = list(db.places),
    slides = all.slice(0, 5),
    p = slides[slide];
  const items = all.filter((x) => kind === "All" || x.kind === kind);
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
        <div className="caption">
          <small>
            Al Dhafra <i>/</i> 0{slide + 1}
          </small>
          <button onClick={() => open(p)}>
            <h1>{p.name}</h1>
          </button>
          <em>{p.subtitle}</em>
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
      <section className="wrap" id="discover">
        <div className="row">
          <h2>Discover Al Dhafra</h2>
          <button className="link" onClick={() => toggle(!map)}>
            <MapTrifold />
            {map ? "View grid" : "Map view"}
          </button>
        </div>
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
                <Picture id={x.pic} />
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
              <button onClick={() => open(x)}>
                <h3>{x.name}</h3>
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
      {detail && (
        <div className="veil" onClick={() => open(undefined)}>
          <section
            className="dialog"
            role="dialog"
            aria-label={detail.name}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <small>{detail.kind}</small>
              <button aria-label="Close" onClick={() => open(undefined)}>
                <X />
              </button>
            </div>
            <div className="image">
              <Picture id={detail.pic} />
            </div>
            <h2>{detail.name}</h2>
            <p>{detail.description}</p>
            <p>
              {detail.minutes} min ·{" "}
              {detail.price ? money(detail.price) + " per guest" : "Free entry"}{" "}
              · Demo visit
            </p>
            <button
              className="btn"
              onClick={() => {
                add(detail.id);
                open(undefined);
              }}
            >
              {t.stops.includes(detail.id)
                ? "Remove from journey"
                : "Add to journey"}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
