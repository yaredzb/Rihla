"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { Maximize2, Pause, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * "How RIHLA works": a screen recording of the real app, made by
 * scripts/record-walkthrough.mjs. Re-run that script after UI changes; it
 * rewrites the video and walkthrough.json (chapters and captions) together.
 */
export type ChapterId = "plan" | "trip" | "book" | "business" | "end";
export type FilmHandle = { playFrom: (chapter: ChapterId) => void };

type Timeline = { duration: number; chapters: { id: string; start: number; end: number }[]; captions: { at: number; text: string }[] };
// Loaded at runtime from public/film, so the app builds and runs even before a film is recorded.
const EMPTY: Timeline = { duration: 0, chapters: [{ id: "plan", start: 0, end: 1 }], captions: [] };
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function WalkthroughFilm({
  className,
  onChapterChange,
  ref,
}: {
  className?: string;
  onChapterChange?: (id: ChapterId) => void;
  ref?: React.Ref<FilmHandle>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [T, setTimeline] = useState<Timeline>(EMPTY);
  const [missing, setMissing] = useState(false);
  const [t, setT] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    fetch("/film/walkthrough.json")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((v: Timeline) => {
        setTimeline(v);
        setDuration(v.duration);
      })
      .catch(() => setMissing(true));
  }, []);
  const [playing, setPlaying] = useState(false);

  const chapter = T.chapters.findLast((c) => t >= c.start) ?? T.chapters[0]!;
  // The end card carries its own closing remark, so no caption over it.
  const caption = chapter.id === "end" ? undefined : T.captions.findLast((c) => t >= c.at);

  // Play while on screen (muted, so browsers allow it); stop when scrolled away.
  useEffect(() => {
    const el = box.current;
    const v = video.current;
    if (!el || !v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e!.isIntersecting && !userPaused.current && !reduce) v.play().catch(() => {});
        else if (!e!.isIntersecting) v.pause();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const notify = useRef(onChapterChange);
  useEffect(() => {
    notify.current = onChapterChange;
  });
  useEffect(() => {
    notify.current?.(chapter.id as ChapterId);
  }, [chapter.id]);

  function seek(s: number) {
    const v = video.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(s, duration - 0.05));
    setT(v.currentTime);
  }
  function toggle() {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  }

  useImperativeHandle(ref, () => ({
    playFrom(id) {
      const c = T.chapters.find((x) => x.id === id);
      if (!c) return;
      seek(c.start + 0.05);
      userPaused.current = false;
      video.current?.play().catch(() => {});
    },
  }));

  if (missing)
    return (
      <div className={cn("grid aspect-video w-full place-items-center rounded-[28px] bg-secondary p-8 text-center text-muted-foreground ring-1 ring-ink/10 sm:rounded-[36px]", className)}>
        The walkthrough video hasn&apos;t been recorded yet. Run <code>node scripts/record-walkthrough.mjs</code> in frontend/.
      </div>
    );

  return (
    <div
      ref={box}
      role="region"
      aria-roledescription="video"
      aria-label="How RIHLA works: a recording of the app"
      className={cn(
        "group relative aspect-video w-full overflow-hidden rounded-[28px] bg-[#f3f3ef] shadow-[0_30px_80px_-30px_rgba(18,55,67,0.5)] ring-1 ring-ink/10 sm:rounded-[36px]",
        className,
      )}
    >
      <video
        ref={video}
        src="/film/walkthrough.mp4"
        poster="/film/poster.jpg"
        muted
        playsInline
        loop
        preload="metadata"
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || T.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setMissing(true)}
        className="absolute inset-0 size-full object-cover"
      >
        <track kind="captions" />
      </video>

      {/* What is happening on screen */}
      {caption && (
        <p
          key={caption.at}
          aria-live="polite"
          className="pointer-events-none absolute bottom-3 left-1/2 z-30 max-w-[80%] -translate-x-1/2 animate-in rounded-2xl bg-ink/85 px-3.5 py-2 text-center text-xs text-paper shadow-lg backdrop-blur transition-[bottom] fade-in duration-300 group-focus-within:bottom-16 group-hover:bottom-16 sm:bottom-5 sm:text-sm sm:group-hover:bottom-20"
        >
          {caption.text}
        </p>
      )}

      {/* Click the picture to pause or play */}
      <button onClick={toggle} aria-label={playing ? "Pause the walkthrough" : "Play the walkthrough"} className="absolute inset-0 z-20 cursor-pointer">
        {!playing && (
          <span className="grid size-full place-items-center bg-ink/10 transition-colors hover:bg-ink/15">
            <span className="grid size-16 place-items-center rounded-full bg-garnet text-paper shadow-xl sm:size-20">
              <Play className="size-7 translate-x-0.5 fill-current sm:size-8" />
            </span>
          </span>
        )}
      </button>

      {/* Controls: hidden until hover or keyboard focus */}
      <div className="absolute inset-x-3 bottom-3 z-40 flex translate-y-2 items-center gap-3 rounded-full bg-ink/75 px-3 py-2 text-paper opacity-0 backdrop-blur transition-all duration-300 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 sm:inset-x-5 sm:bottom-5">
        <button onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="grid size-8 place-items-center rounded-full hover:bg-paper/15">
          {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
        </button>
        <div className="relative h-1.5 flex-1">
          <div className="absolute inset-0 flex gap-0.5 overflow-hidden rounded-full">
            {T.chapters.map((c) => (
              <span key={c.id} className="relative h-full bg-paper/25" style={{ flex: c.end - c.start }}>
                <span
                  className="absolute inset-y-0 left-0 bg-paper"
                  style={{ width: `${Math.max(0, Math.min(1, (t - c.start) / (c.end - c.start))) * 100}%` }}
                />
              </span>
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={t}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek"
            aria-valuetext={`${fmt(t)} of ${fmt(duration)}`}
            className="absolute -inset-y-2 inset-x-0 w-full cursor-pointer opacity-0"
          />
        </div>
        <span className="w-20 text-right text-xs tabular-nums text-paper/80">
          {fmt(t)} / {fmt(duration)}
        </span>
        <button onClick={() => seek(0)} aria-label="Restart" className="hidden size-8 place-items-center rounded-full hover:bg-paper/15 sm:grid">
          <RotateCcw className="size-4" />
        </button>
        <button
          onClick={() => box.current?.requestFullscreen?.().catch(() => {})}
          aria-label="Full screen"
          className="hidden size-8 place-items-center rounded-full hover:bg-paper/15 sm:grid"
        >
          <Maximize2 className="size-4" />
        </button>
      </div>
    </div>
  );
}
