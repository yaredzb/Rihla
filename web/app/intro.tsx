// First-visit explainer: the step strip under the hero, then who RIHLA serves.
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Compass,
  Play,
  Storefront,
  Truck,
} from "@phosphor-icons/react";
import { flow } from "./flow";

export function StepStrip() {
  return (
    <ol className="actionbar strip" aria-label="How RIHLA works">
      {flow.map(([id, label, text], i) => (
        <li key={id}>
          <span className="strip-num">{i + 1}</span>
          <div>
            <b>{label}</b>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

// A silent, captioned walkthrough. It loads and starts when it scrolls into
// view and pauses when it leaves. Visitors who ask their device for less motion
// or less data get a play button instead.
export function Walkthrough({ go, startExample }: any) {
  const [kind, play] = useState("");
  const frame = useRef<HTMLDivElement>(null),
    video = useRef<HTMLVideoElement>(null),
    away = useRef(false), // paused by scrolling, not by the visitor
    stopped = useRef(false);
  const start = () =>
    play(matchMedia("(max-width: 760px)").matches ? "phone" : "wide");
  useEffect(() => {
    const calm =
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (navigator as any).connection?.saveData;
    const watch = new IntersectionObserver(
      ([entry]) => {
        const v = video.current;
        if (entry.isIntersecting) {
          if (!v) {
            if (!calm) start();
          } else if (!stopped.current) v.play().catch(() => {});
        } else if (v && !v.paused) {
          away.current = true;
          v.pause();
        }
      },
      { threshold: 0.35 },
    );
    watch.observe(frame.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <section className="wrap walk" aria-labelledby="walk-title">
      <div className="walk-head">
        <h2 id="walk-title">See how RIHLA works</h2>
        <p>
          Follow a family of five from a typed wish list to a collected order.
          Captions explain each step, so you don’t need sound.
        </p>
        <div className="actions">
          <button className="btn" onClick={() => go("Journey")}>
            Plan my trip <ArrowRight />
          </button>
          <button className="link" onClick={startExample}>
            Open an example trip
          </button>
        </div>
      </div>
      <div className="walk-frame" ref={frame}>
        {kind ? (
          <video
            ref={video}
            loop
            onPlay={() => (stopped.current = false)}
            onPause={() => {
              stopped.current = !away.current;
              away.current = false;
            }}
            src={`/video/rihla-${kind}.mp4`}
            poster={`/video/rihla-${kind}.jpg`}
            controls
            autoPlay
            muted
            playsInline
            aria-label="Captioned walkthrough: describe a trip, check it, compare plans, then collect the order."
          >
            <a href={`/video/rihla-${kind}.mp4`}>Open the video</a>
          </video>
        ) : (
          <button aria-label="Play the walkthrough video" onClick={start}>
            <picture>
              <source
                media="(max-width: 760px)"
                srcSet="/video/rihla-phone.jpg"
              />
              <img src="/video/rihla-wide.jpg" alt="" loading="lazy" />
            </picture>
            <span className="walk-play">
              <Play size={26} weight="fill" /> Watch, about 40 seconds
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

export default function WhoItServes({ go, startExample }: any) {
  const roles = [
    [
      Compass,
      "Visitors",
      "Get a route, a shopping list and a pickup point that fit your budget, with the local option priced next to the cheapest one.",
      "See an example trip",
      startExample,
    ],
    [
      Storefront,
      "Local businesses",
      "Farms, kitchens and craft families reach travellers already heading their way, and see what visitors couldn’t find.",
      "Open the business portal",
      () => go("Business"),
    ],
    [
      Truck,
      "Hotels and camps",
      "Set up repeat deliveries from local suppliers and approve each quote before it’s ordered.",
      "Open the supply desk",
      () => go("Supply"),
    ],
  ] as const;
  return (
    <section className="intro wrap" aria-labelledby="intro-title">
      <div className="intro-head">
        <small>Why RIHLA</small>
        <h2 id="intro-title">
          A trip planner where every purchase can support a local business.
        </h2>
        <p>
          Al Dhafra is Abu Dhabi’s largest and least populated region. Its
          farms, kitchens and craft families are easy to miss when everything
          comes from one supermarket. RIHLA makes local the convenient choice,
          and shows you what each choice costs.
        </p>
      </div>
      <ul className="intro-steps">
        {roles.map(([Icon, title, text, label, act]) => (
          <li key={title}>
            <Icon size={30} />
            <h3>{title}</h3>
            <p>{text}</p>
            <button className="link" onClick={act}>
              {label} <ArrowRight />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
