// First-visit explainer: the step strip under the hero, then the walkthrough.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Play } from "@phosphor-icons/react";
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
          RIHLA makes buying local the convenient choice. Follow a family of
          five from a wish list to a collected order, with a caption for each
          step.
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
