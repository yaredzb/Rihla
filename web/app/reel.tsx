// A row of cards that glides along by itself and can also be swiped, scrolled
// or stepped with the arrow at each end. It turns round at the last card. A
// resting mouse does not stop it, only a moving one, so nothing slides away from
// a click. It stays still for visitors who ask their device for less motion.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";

const SPEED = 45, // pixels a second
  REST = 2500, // quiet time after someone moves the row
  AIM = 900; // and after the mouse last moved over it

export function Reel({ label, hold, children }: any) {
  const row = useRef<HTMLDivElement>(null),
    rest = useRef(0),
    held = useRef(0); // someone is moving the row: let go at once
  const [auto, setAuto] = useState(true),
    [fits, setFits] = useState(false);
  const wait = (ms: number) =>
    (rest.current = Math.max(rest.current, Date.now() + ms));
  const grab = () => (held.current = Date.now() + REST);
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function move(way: number) {
    const el = row.current!,
      cards = el.firstElementChild!.children as HTMLCollectionOf<HTMLElement>,
      end = el.scrollWidth - el.clientWidth;
    const step =
      cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 0;
    let left = el.scrollLeft + way * step;
    // Past either end, carry on from the other side.
    if (way > 0 && el.scrollLeft >= end - 4) left = 0;
    if (way < 0 && el.scrollLeft <= 4) left = end;
    el.scrollTo({ left, behavior: calm() ? "auto" : "smooth" });
  }
  useEffect(() => {
    if (calm()) setAuto(false);
    const size = new ResizeObserver(([e]) =>
      setFits(e.target.scrollWidth <= e.target.clientWidth + 4),
    );
    size.observe(row.current!);
    return () => size.disconnect();
  }, []);
  useEffect(() => {
    if (!auto || hold || fits) return;
    const el = row.current!,
      track = el.firstElementChild as HTMLElement;
    let seen = false,
      at = el.scrollLeft,
      way = 1,
      pace = 0, // eases between still and full speed
      last = performance.now(),
      frame = 0;
    const watch = new IntersectionObserver(([e]) => (seen = e.isIntersecting), {
      threshold: 0.2,
    });
    watch.observe(el);
    const glide = (now: number) => {
      const t = Math.min(now - last, 50) / 1000;
      last = now;
      frame = requestAnimationFrame(glide);
      if (Date.now() < held.current) {
        pace = 0;
        at = el.scrollLeft;
        track.style.transform = "";
        return;
      }
      const go =
        seen &&
        Date.now() >= rest.current &&
        !el.querySelector(":focus-visible");
      pace += ((go ? 1 : 0) - pace) * Math.min(1, t * 5);
      if (!go && pace < 0.02) return;
      const end = el.scrollWidth - el.clientWidth;
      at += way * pace * SPEED * t;
      if (at >= end) way = -1;
      if (at <= 0) way = 1;
      at = Math.max(0, Math.min(end, at));
      el.scrollLeft = at;
      // Scrolling moves in whole pixels; the rest keeps a slow glide smooth.
      track.style.transform = `translateX(${el.scrollLeft - at}px)`;
    };
    frame = requestAnimationFrame(glide);
    return () => {
      cancelAnimationFrame(frame);
      track.style.transform = "";
      watch.disconnect();
    };
  }, [auto, hold, fits]);
  return (
    <div className="reel" role="group" aria-label={label}>
      <div
        className="reel-row"
        ref={row}
        onPointerMove={(e) => e.pointerType === "mouse" && wait(AIM)}
        onTouchMove={() => grab()}
        onWheel={(e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && grab()}
      >
        <div className="reel-track">{children}</div>
      </div>
      {!fits && (
        <>
          <button
            className="reel-prev"
            aria-label="Previous places"
            onClick={() => {
              grab();
              move(-1);
            }}
          >
            <ArrowLeft />
          </button>
          <button
            className="reel-next"
            aria-label="Next places"
            onClick={() => {
              grab();
              move(1);
            }}
          >
            <ArrowRight />
          </button>
        </>
      )}
    </div>
  );
}
