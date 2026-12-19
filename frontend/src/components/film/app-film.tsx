"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Check, Pause, Play, RotateCcw, Star } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Timeline                                                            */
/* ------------------------------------------------------------------ */

const CHAPTERS = [
  { id: "intro", label: "Meet RIHLA", start: 0, end: 5 },
  { id: "ask", label: "Ask", start: 5, end: 12 },
  { id: "plan", label: "Get a plan", start: 12, end: 19 },
  { id: "discover", label: "Discover", start: 19, end: 26 },
  { id: "supplies", label: "What to bring", start: 26, end: 33 },
  { id: "book", label: "Book", start: 33, end: 39 },
  { id: "track", label: "Track & rate", start: 39, end: 46 },
  { id: "whatson", label: "What's on", start: 46, end: 51 },
  { id: "business", label: "For businesses", start: 51, end: 59 },
  { id: "outro", label: "Your day", start: 59, end: 64 },
] as const;
const TOTAL = 64;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Eased 0→1 progress between local seconds a and b. */
const seg = (p: number, a: number, b: number) => ease(clamp((p - a) / (b - a)));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Cursor path: [time, x, y, pressed?] keyframes in stage pixels. */
type Key = [number, number, number, boolean?];
function along(p: number, keys: Key[]) {
  let prev = keys[0]!;
  for (const k of keys) {
    if (p < k[0]) {
      const f = seg(p, prev[0], k[0]);
      return { x: lerp(prev[1], k[1], f), y: lerp(prev[2], k[2], f), down: false };
    }
    prev = k;
  }
  return { x: prev[1], y: prev[2], down: !!prev[3] };
}
function clicked(p: number, at: number) {
  return p >= at && p < at + 0.25;
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function Cursor({ x, y, down }: { x: number; y: number; down: boolean }) {
  return (
    <div className="pointer-events-none absolute z-30" style={{ left: x + 166, top: y, transform: `translate(-30%, -8%) scale(${down ? 0.86 : 1})`, transition: "transform 120ms" }}>
      {down && <span className="absolute top-1 left-2 size-10 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-copper/40" />}
      <svg width="46" height="52" viewBox="0 0 46 52" className="drop-shadow-[0_6px_10px_rgba(18,55,67,0.35)]">
        <path
          d="M14 4c2.2 0 4 1.8 4 4v14.5l1.6-.4c2-.5 4 .7 4.6 2.6l.2.8 1.2-.3c2-.5 4 .6 4.6 2.6l.3 1 .8-.2c2.1-.5 4.2.8 4.7 2.9l2.3 9.6c1.6 6.8-2.6 13.6-9.4 15.2l-4.4 1c-5.6 1.3-11.4-1.2-14.2-6.2L4.6 34.3c-1-1.8-.4-4.1 1.4-5.1 1.7-1 3.8-.6 5 .9L10 28V8c0-2.2 1.8-4 4-4Z"
          fill="#fbfbf9"
          stroke="#123743"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** Soft-focus app screen behind the focused card (the reference's depth of field). */
function BlurApp({ kind, zoom }: { kind: "home" | "map" | "list" | "work"; zoom: number }) {
  return (
    <div className="absolute inset-0" style={{ transform: `scale(${1.06 + zoom * 0.05})`, filter: "blur(7px)", opacity: 0.9 }}>
      <div className="absolute inset-0 bg-[#f3f3ef]" />
      {kind === "home" && (
        <>
          <div className="absolute inset-x-0 top-0 h-full bg-cover bg-center" style={{ backgroundImage: "url(/img/photos/forts.jpg)" }} />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/40 to-garnet/70" />
        </>
      )}
      {kind === "map" && (
        <svg viewBox="0 0 1280 720" className="absolute inset-0 size-full">
          <rect width="1280" height="720" fill="#e9ece6" />
          <path d="M0 520 C 300 470 520 560 800 500 S 1180 420 1280 460 V720 H0Z" fill="#e2dccd" />
          <path d="M120 120 C 400 300 600 260 760 420 S 1000 620 1240 660" stroke="#fbfbf9" strokeWidth="14" fill="none" />
          <path d="M80 600 C 400 500 700 380 1200 160" stroke="#fbfbf9" strokeWidth="10" fill="none" />
          {[...Array(9)].map((_, i) => (
            <circle key={i} cx={180 + i * 120} cy={240 + ((i * 97) % 260)} r="12" fill={i % 3 ? "#123743" : "#94523f"} />
          ))}
        </svg>
      )}
      {(kind === "list" || kind === "work") && (
        <div className="absolute inset-0 p-16">
          <div className="h-10 w-80 rounded-lg bg-ink/15" />
          <div className="mt-10 grid grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-white shadow-sm" />
            ))}
          </div>
          {kind === "work" && <div className="absolute top-36 left-16 h-[460px] w-48 rounded-2xl bg-ink/80" />}
        </div>
      )}
      <div className="absolute inset-x-0 top-0 h-16 bg-[#f3f3ef]/90" />
    </div>
  );
}

/** The sharp, floating card in front. */
function Focus({ p, children, className, from = 0.2 }: { p: number; children: React.ReactNode; className?: string; from?: number }) {
  const k = seg(p, from, from + 0.9);
  return (
    <div
      className={cn("absolute top-1/2 left-[63%] rounded-[26px] border border-white/70 bg-[#fbfbf9]/95 shadow-[0_40px_80px_-20px_rgba(18,55,67,0.45)]", className)}
      style={{ transform: `translate(-50%, -50%) translateY(${(1 - k) * 40}px) scale(${0.92 + k * 0.08})`, opacity: k }}
    >
      <div className="pointer-events-none absolute -inset-10 -z-10 rounded-[40px] bg-[radial-gradient(closest-side,rgba(196,218,221,0.9),transparent)]" />
      {children}
    </div>
  );
}

function Caption({ p, n, title, body }: { p: number; n: number; title: string; body: string }) {
  const k = seg(p, 0.4, 1.2);
  return (
    <div className="absolute bottom-24 left-10 z-20 max-w-[390px] rounded-[24px] border border-white/60 bg-[#fbfbf9]/85 px-7 py-6 shadow-[0_20px_50px_-20px_rgba(18,55,67,0.35)] backdrop-blur-md" style={{ opacity: k, transform: `translateY(${(1 - k) * 16}px)` }}>
      <p className="text-[15px] font-semibold tracking-[0.2em] text-copper uppercase">Step {n}</p>
      <p className="mt-1 font-serif text-[44px] leading-[1.05] text-ink">{title}</p>
      <p className="mt-2 text-[18px] leading-snug text-ink/70">{body}</p>
    </div>
  );
}

function Underline({ p, a, b, width = 260 }: { p: number; a: number; b: number; width?: number }) {
  const k = seg(p, a, b);
  return (
    <svg width={width} height="22" viewBox="0 0 260 22" className="absolute -bottom-3 left-0" preserveAspectRatio="none">
      <path
        d="M4 14 C 60 4, 120 20, 180 9 S 240 8, 256 12"
        fill="none"
        stroke="#94523f"
        strokeWidth="7"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={1 - k}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scenes (p = seconds since the scene started)                        */
/* ------------------------------------------------------------------ */

function Intro({ p }: { p: number }) {
  const t1 = seg(p, 0.2, 1);
  const t2 = seg(p, 0.6, 1.4);
  const circle = seg(p, 0.4, 1.8);
  return (
    <div className="absolute inset-0 bg-[#f3f3ef]">
      <div className="absolute top-1/2 left-[110px] -translate-y-1/2">
        <p className="text-[96px] leading-[0.95] font-semibold tracking-tight text-ink" style={{ opacity: t1, transform: `translateY(${(1 - t1) * 30}px)` }}>
          Meet
        </p>
        <p className="relative inline-block font-serif text-[120px] leading-[1] text-garnet italic" style={{ opacity: t2, transform: `translateY(${(1 - t2) * 30}px)` }}>
          RIHLA
          <Underline p={p} a={1.3} b={2.3} width={330} />
        </p>
        <p className="mt-8 text-[26px] text-ink/70" style={{ opacity: seg(p, 2, 2.8) }}>
          Your trip planner for Al Dhafra.
        </p>
      </div>
      <div
        className="absolute top-1/2 right-[-90px] grid size-[620px] -translate-y-1/2 place-items-center rounded-full border-[14px] border-ink bg-[#fbfbf9]"
        style={{ transform: `translateY(-50%) scale(${0.6 + circle * 0.4}) rotate(${(1 - circle) * -20}deg)`, opacity: circle }}
      >
        <LogoMark className="size-[300px]" />
      </div>
    </div>
  );
}

function Ask({ p }: { p: number }) {
  const prompt = "A Liwa day for five with dates and lunch under AED 800";
  const n = Math.floor(seg(p, 1.4, 4.4) * prompt.length);
  const c = along(p, [
    [0, 980, 640],
    [1.2, 620, 368],
    [4.6, 620, 368],
    [5.4, 870, 368],
    [5.6, 870, 368, true],
    [8, 870, 368],
  ]);
  const sent = p > 5.6;
  return (
    <>
      <BlurApp kind="home" zoom={seg(p, 0, 8)} />
      <Focus p={p} className="w-[640px] p-7">
        <div className="flex items-center gap-2 text-[15px] font-medium text-garnet">
          <LogoMark className="size-6" /> Ask RIHLA
        </div>
        <div className="mt-4 flex min-h-[92px] items-start gap-3 rounded-2xl border border-ink/15 bg-white p-4 text-[22px] text-ink">
          <span className="flex-1">
            {sent ? "" : prompt.slice(0, n)}
            {!sent && <span className="ml-0.5 inline-block h-6 w-[2px] translate-y-1 animate-pulse bg-garnet" />}
            {sent && <span className="text-ink/40">Planning your day…</span>}
          </span>
          <span className={cn("grid size-11 place-items-center rounded-full text-paper transition-colors", n >= prompt.length ? "bg-garnet" : "bg-garnet/40")}>↑</span>
        </div>
        {sent && (
          <div className="mt-4 ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-garnet px-4 py-2.5 text-[17px] text-paper" style={{ opacity: seg(p, 5.7, 6.2) }}>
            {prompt}
          </div>
        )}
      </Focus>
      <Caption p={p} n={1} title="Ask in your own words" body="Tell RIHLA one place, your group and your budget." />
      <Cursor {...c} down={clicked(p, 5.4)} />
    </>
  );
}

function PlanScene({ p }: { p: number }) {
  const count = seg(p, 1, 2.6);
  const applied = p > 5.4;
  const c = along(p, [
    [0, 1100, 650],
    [4, 760, 520],
    [5.2, 760, 520],
    [5.4, 760, 520, true],
    [8, 760, 520],
  ]);
  const stops = ["Date palm grove · 9:10", "Lunch at Umm Salem Kitchen · 12:30", "Forts of the Liwa crescent · 15:00"];
  return (
    <>
      <BlurApp kind="home" zoom={seg(p, 0, 8)} />
      <Focus p={p} className="w-[600px] overflow-hidden">
        <div className="flex items-center justify-between bg-ink px-6 py-4 text-paper">
          <span className="font-serif text-[24px]">Your Liwa day</span>
          <span className={cn("rounded-full px-3 py-1 text-[13px] font-medium", applied ? "bg-opal text-ink" : "bg-paper/15")}>
            {applied ? "✓ Applied to my trip" : "Proposal"}
          </span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-ink/10 border-b border-ink/10">
          {[
            [`${Math.round(lerp(0, 6, count))} h ${Math.round(lerp(0, 40, count))} m`, "Day length"],
            [`AED ${Math.round(lerp(0, 712, count))}`, "Total for 5"],
            [`${Math.round(lerp(0, 3, count))} stops`, "Plus 1 pickup"],
          ].map(([v, l]) => (
            <div key={l} className="px-5 py-4">
              <p className="font-serif text-[28px] text-ink">{v}</p>
              <p className="text-[14px] text-ink/60">{l}</p>
            </div>
          ))}
        </div>
        <ul className="space-y-2 px-6 py-5">
          {stops.map((s, i) => {
            const k = seg(p, 1.6 + i * 0.4, 2.2 + i * 0.4);
            return (
              <li key={s} className="flex items-center gap-3 text-[18px] text-ink" style={{ opacity: k, transform: `translateX(${(1 - k) * -20}px)` }}>
                <span className="grid size-7 place-items-center rounded-full bg-garnet text-[13px] text-paper">{i + 1}</span> {s}
              </li>
            );
          })}
        </ul>
        <div className="px-6 pb-6">
          <span className={cn("block rounded-full py-3 text-center text-[17px] font-medium", applied ? "bg-secondary text-ink" : "bg-garnet text-paper")}>
            {applied ? "Review in My trip →" : "Apply to my trip"}
          </span>
        </div>
      </Focus>
      <Caption p={p} n={2} title="Get a real plan" body="Route, timing and costs — nothing changes until you apply it." />
      <Cursor {...c} down={clicked(p, 5.2)} />
    </>
  );
}

function DiscoverScene({ p }: { p: number }) {
  const swipe = seg(p, 2.6, 3.6);
  const pair = seg(p, 4.2, 5);
  const c = along(p, [
    [0, 1100, 300],
    [1.8, 640, 330],
    [2.6, 640, 330, true],
    [3.6, 900, 320, true],
    [4.2, 900, 320],
    [5.6, 812, 548],
    [5.8, 812, 548, true],
    [8, 812, 548],
  ]);
  return (
    <>
      <BlurApp kind="map" zoom={seg(p, 0, 8)} />
      {/* map pins popping in */}
      {[
        [180, 150],
        [420, 250],
        [1130, 140],
        [1160, 430],
      ].map(([x, y], i) => {
        const k = seg(p, 0.3 + i * 0.2, 0.8 + i * 0.2);
        return (
          <span
            key={i}
            className="absolute z-10 grid size-9 place-items-center rounded-full border-[3px] border-paper bg-ink text-[13px] font-semibold text-paper shadow-lg"
            style={{ left: x, top: y, transform: `scale(${k})` }}
          >
            {i + 1}
          </span>
        );
      })}
      <Focus p={p} className="w-[420px] p-4" from={0.4}>
        <div className="relative overflow-hidden rounded-2xl" style={{ transform: `translateX(${swipe * 220}px) rotate(${swipe * 10}deg)`, opacity: 1 - swipe * 0.9 }}>
          <div className="h-[210px] bg-cover bg-center" style={{ backgroundImage: "url(/img/photos/forts.jpg)" }} />
          <span className="absolute top-4 left-4 rounded-lg border-2 border-emerald-500 bg-white/90 px-3 py-1 text-[16px] font-bold text-emerald-700" style={{ opacity: swipe * 3 }}>
            ADD
          </span>
          <div className="bg-white p-4">
            <p className="font-serif text-[26px] text-ink">Forts of the Liwa crescent</p>
            <p className="text-[15px] text-ink/60">Heritage · 18 min from your route</p>
          </div>
        </div>
        <div className="mt-3 rounded-2xl border border-copper/30 bg-white p-3" style={{ opacity: pair, transform: `translateY(${(1 - pair) * 20}px)` }}>
          <p className="text-[12px] font-semibold tracking-wider text-copper uppercase">✦ Pairs well with the forts</p>
          <div className="mt-2 flex items-center gap-3">
            <span className="size-12 rounded-lg bg-cover bg-center" style={{ backgroundImage: "url(/img/photos/honey.jpg)" }} />
            <span className="flex-1">
              <span className="block text-[17px] font-medium text-ink">Umm Salem Kitchen</span>
              <span className="text-[14px] text-ink/60">Coffee or a meal close by</span>
            </span>
            <span className={cn("grid size-9 place-items-center rounded-full text-paper", p > 5.8 ? "bg-secondary text-garnet" : "bg-garnet")}>
              {p > 5.8 ? <Check className="size-4" /> : "+"}
            </span>
          </div>
        </div>
      </Focus>
      <Caption p={p} n={3} title="Discover on the map" body="Swipe to add places. RIHLA suggests what pairs well with them." />
      <Cursor {...c} down={c.down || clicked(p, 5.6)} />
    </>
  );
}

function BookScene({ p }: { p: number }) {
  const line = seg(p, 0.8, 2.4);
  const done = p > 4.4;
  const c = along(p, [
    [0, 1100, 660],
    [3.4, 640, 548],
    [4.2, 640, 548],
    [4.4, 640, 548, true],
    [7, 640, 548],
  ]);
  return (
    <>
      <BlurApp kind="list" zoom={seg(p, 0, 7)} />
      <Focus p={p} className="w-[620px] p-6">
        <p className="font-serif text-[28px] text-ink">Route & cost</p>
        <svg viewBox="0 0 560 150" className="mt-3 w-full">
          <path d="M30 110 C 140 20, 260 140, 380 60 S 520 40, 540 90" fill="none" stroke="#12374322" strokeWidth="10" strokeLinecap="round" />
          <path
            d="M30 110 C 140 20, 260 140, 380 60 S 520 40, 540 90"
            fill="none"
            stroke="#471d30"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - line}
          />
          {[
            [30, 110],
            [200, 82],
            [380, 60],
            [540, 90],
          ].map(([x, y], i) => (
            <g key={i} style={{ opacity: line > i / 3 - 0.05 ? 1 : 0.2 }}>
              <circle cx={x} cy={y} r="13" fill="#123743" stroke="#fbfbf9" strokeWidth="3" />
              <text x={x} y={y! + 5} textAnchor="middle" fontSize="13" fill="#fbfbf9" fontWeight="600">
                {i + 1}
              </text>
            </g>
          ))}
        </svg>
        <div className="mt-2 flex items-center justify-between rounded-2xl bg-secondary/70 px-5 py-4">
          <span className="text-[17px] text-ink/70">Total for 5 travellers</span>
          <span className="font-serif text-[30px] text-ink">AED 712</span>
        </div>
        <div className="relative mt-4 h-[52px]">
          <span
            className="absolute inset-0 grid place-items-center rounded-full bg-garnet text-[18px] font-medium text-paper"
            style={{ opacity: done ? 0 : 1, transition: "opacity 300ms" }}
          >
            Book this trip · AED 712
          </span>
          <span
            className="absolute inset-0 flex items-center justify-center gap-2 rounded-full bg-opal text-[18px] font-medium text-ink"
            style={{ opacity: done ? 1 : 0, transform: `scale(${done ? 1 : 0.9})`, transition: "all 300ms" }}
          >
            <Check className="size-5" /> Booked — suppliers notified
          </span>
        </div>
      </Focus>
      <Caption p={p} n={5} title="Book in one step" body="Stock is held while you confirm. Pay suppliers at pickup." />
      <Cursor {...c} down={clicked(p, 4.2)} />
    </>
  );
}

function TrackScene({ p }: { p: number }) {
  const steps = ["Received", "Preparing", "Ready", "Collected"];
  const at = Math.min(3, Math.floor(seg(p, 0.6, 3.6) * 4));
  const stars = Math.round(seg(p, 4.4, 5.6) * 5);
  const c = along(p, [
    [0, 1100, 640],
    [4, 560, 522],
    [5.6, 712, 522],
    [8, 712, 522],
  ]);
  return (
    <>
      <BlurApp kind="list" zoom={seg(p, 0, 8)} />
      <Focus p={p} className="w-[600px] overflow-hidden">
        <div className="flex items-center justify-between bg-ink px-6 py-4 text-paper">
          <span className="font-serif text-[22px]">Liwa day · #A41C</span>
          <span className="rounded-full bg-paper px-3 py-1 text-[13px] font-medium text-garnet">{steps[at]}</span>
        </div>
        <div className="px-6 py-5">
          <p className="text-[17px] font-medium text-ink">Umm Salem Kitchen</p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {steps.map((s, i) => (
              <div key={s}>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-garnet transition-all duration-500" style={{ width: i <= at ? "100%" : "0%" }} />
                </div>
                <p className={cn("mt-1.5 text-[13px]", i <= at ? "text-ink" : "text-ink/40")}>{s}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-ink/10 px-6 py-5" style={{ opacity: seg(p, 3.6, 4.2) }}>
          <p className="font-serif text-[24px] text-ink">How was Umm Salem Kitchen?</p>
          <div className="mt-2 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} className={cn("size-10 transition-all", n <= stars ? "scale-110 fill-copper text-copper" : "text-ink/20")} />
            ))}
            <span className="ml-3 text-[18px] font-medium text-copper">{stars === 5 ? "Excellent" : ""}</span>
          </div>
          <p className="mt-3 rounded-xl border border-ink/10 bg-white px-4 py-3 text-[16px] text-ink/80" style={{ opacity: seg(p, 5.8, 6.4) }}>
            The machboos was ready right on time. Lovely family.
          </p>
        </div>
      </Focus>
      <Caption p={p} n={6} title="Follow it, then rate it" body="See each order move to ready, and rate every place and supplier." />
      <Cursor {...c} down={p > 4.4 && p < 5.6 && Math.floor(p * 4) % 2 === 0} />
    </>
  );
}

function SuppliesScene({ p }: { p: number }) {
  const want = "dates";
  const n = Math.floor(seg(p, 2.4, 3.4) * want.length);
  const found = p > 3.5;
  const added = p > 4.9;
  const c = along(p, [
    [0, 1120, 660],
    [2, 640, 196],
    [2.2, 640, 196, true],
    [3.8, 640, 196],
    [4.7, 872, 262],
    [4.9, 872, 262, true],
    [7, 872, 262],
  ]);
  const ideas = [
    ["For Date palm grove", "1 × Sidr honey", "Liwa Beekeepers"],
    ["For the dunes", "10 × Drinking water", "No shops out there"],
    ["For your day", "5 × Chicken machboos", "Umm Salem Kitchen"],
  ];
  return (
    <>
      <BlurApp kind="list" zoom={seg(p, 0, 7)} />
      <Focus p={p} className="w-[620px] p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-8 place-items-center rounded-full bg-garnet text-[14px] font-semibold text-paper">3</span>
          <span className="font-serif text-[24px] text-ink">Supplies to pick up</span>
        </div>
        <p className="mt-4 text-[14px] font-medium text-ink">What do you want to bring?</p>
        <div className="mt-1.5 flex h-12 items-center gap-2 rounded-full border border-ink/20 bg-white px-4 text-[18px] text-ink">
          <span className="text-ink/40">⌕</span>
          {n ? want.slice(0, n) : <span className="text-ink/35">e.g. dates, honey, a tent, تمر</span>}
          {p > 2.2 && p < 3.6 && <span className="inline-block h-5 w-[2px] animate-pulse bg-garnet" />}
        </div>
        <div className="mt-2 flex items-center gap-3 rounded-2xl border border-ink/10 bg-white p-3" style={{ opacity: seg(p, 3.5, 4), transform: `translateY(${found ? 0 : -8}px)` }}>
          <span className="size-11 rounded-lg bg-[#c9a46a]" />
          <span className="flex-1">
            <span className="block text-[16px] font-medium text-ink">Khalas dates · kg</span>
            <span className="text-[13px] text-ink/60">On your route: Liwa Palm Grove, Liwa farms · AED 32</span>
          </span>
          <span className={cn("rounded-full px-4 py-1.5 text-[14px] font-medium", added ? "bg-secondary text-ink" : "bg-garnet text-paper")}>{added ? "✓ Added" : "+ Add"}</span>
        </div>
        <p className="mt-5 text-[13px] font-semibold tracking-wider text-copper uppercase">✦ Suggested for your places</p>
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {ideas.map(([f, what, who], i) => {
            const k = seg(p, 0.6 + i * 0.35, 1.2 + i * 0.35);
            return (
              <li key={what} className="rounded-2xl border border-ink/10 bg-white p-3" style={{ opacity: k, transform: `translateY(${(1 - k) * 14}px)` }}>
                <p className="text-[11px] font-semibold tracking-wide text-copper uppercase">{f}</p>
                <p className="mt-1 text-[15px] font-medium text-ink">{what}</p>
                <p className="text-[12px] text-ink/55">{who}</p>
              </li>
            );
          })}
        </ul>
      </Focus>
      <Caption p={p} n={4} title="Know what to bring" body="Pick your places first. RIHLA suggests supplies, or type what you want." />
      <Cursor {...c} down={clicked(p, 2) || clicked(p, 4.7)} />
    </>
  );
}

function WhatsOnScene({ p }: { p: number }) {
  const rows = [
    ["Al Dhafra Festival", [1, 10, 11, 12], "bg-garnet", true],
    ["Liwa International Festival", [1, 12], "bg-copper", true],
    ["Dates Festival & Auction", [10], "bg-ink", false],
    ["Rutab harvest", [6, 7, 8], "bg-[#8a6a2f]", false],
  ] as const;
  const open = p > 2.9;
  const c = along(p, [
    [0, 1120, 640],
    [2.6, 520, 232],
    [2.8, 520, 232, true],
    [5, 520, 232],
  ]);
  return (
    <>
      <BlurApp kind="home" zoom={seg(p, 0, 5)} />
      <Focus p={p} className="w-[700px] p-6" from={0.1}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[12px] font-semibold tracking-[0.2em] text-copper uppercase">Regional calendar</p>
            <p className="font-serif text-[28px] text-ink">What&apos;s on in Al Dhafra</p>
          </div>
          <span className="relative grid size-11 place-items-center rounded-full bg-secondary text-[20px]">
            🔔
            <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-copper text-[11px] font-semibold text-paper">6</span>
          </span>
        </div>
        <div className="mt-4 grid grid-cols-[200px_1fr] text-[11px] text-ink/55">
          <span />
          <span className="grid grid-cols-12 text-center">
            {"JFMAMJJASOND".split("").map((m, i) => (
              <span key={i} className={cn(i === 11 && "rounded bg-secondary font-semibold text-ink")}>{m}</span>
            ))}
          </span>
        </div>
        <ul className="relative mt-1">
          <span className="absolute top-0 bottom-0 w-px bg-garnet/70" style={{ left: `calc(200px + ${(11.6 / 12) * 100}% - ${(11.6 / 12) * 200}px)` }} />
          {rows.map(([name, months, bar, now], i) => {
            const k = seg(p, 0.5 + i * 0.25, 1.4 + i * 0.25);
            return (
              <li key={name} className="border-b border-ink/10 last:border-0">
                <div className="grid grid-cols-[200px_1fr] items-center py-2">
                  <span className="flex items-center gap-1.5 truncate text-[14px] font-medium text-ink">
                    {name.split(" ").slice(0, 3).join(" ")}
                    {now && <span className="rounded-full bg-copper px-1.5 text-[10px] text-paper">On now</span>}
                  </span>
                  <span className="grid h-3 grid-cols-12 overflow-hidden rounded-full bg-muted">
                    {Array.from({ length: 12 }, (_, m) => (
                      <span key={m} className={cn(months.includes(m + 1 as never) && bar)} style={{ transform: `scaleX(${k})`, transformOrigin: "left" }} />
                    ))}
                  </span>
                </div>
                {i === 0 && open && (
                  <div className="mb-2 flex items-center justify-between rounded-xl bg-secondary/70 px-4 py-2.5" style={{ opacity: seg(p, 2.9, 3.3) }}>
                    <span className="text-[13px] text-ink/70">Madinat Zayed finale · 12 – 19 Dec</span>
                    <span className="flex gap-2">
                      <span className={cn("rounded-full px-3 py-1 text-[12px] font-medium", p > 4 ? "bg-opal text-ink" : "bg-garnet text-paper")}>{p > 4 ? "✓ In your trip" : "+ Add to trip"}</span>
                      <span className="rounded-full border border-ink/20 px-3 py-1 text-[12px] text-ink">Add to calendar</span>
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Focus>
      <Caption p={p} n={7} title="Never miss what's on" body="Festivals and seasons at a glance, plus a feed of offers near your trip." />
      <Cursor {...(p > 3.6 ? along(p, [[3.6, 520, 232], [3.9, 735, 270], [4, 735, 270, true], [5, 735, 270]]) : c)} down={clicked(p, 2.6) || clicked(p, 3.9)} />
    </>
  );
}

function BusinessScene({ p }: { p: number }) {
  const reg = p < 3;
  const pin = seg(p, 1, 1.5);
  const phone = "+971 50 555 0142";
  const typed = Math.floor(seg(p, 1.6, 2.6) * phone.length);
  const s1 = p > 4.8;
  const s2 = p > 6.3;
  const c = reg
    ? along(p, [
        [0, 1120, 640],
        [0.8, 600, 300],
        [1, 600, 300, true],
        [3, 600, 300],
      ])
    : along(p, [
        [3, 600, 300],
        [4.4, 868, 300],
        [4.6, 868, 300, true],
        [6.1, 868, 300],
        [6.3, 868, 300, true],
        [8, 868, 300],
      ]);
  return (
    <>
      <BlurApp kind="work" zoom={seg(p, 0, 8)} />
      <Focus p={p} className="w-[680px] p-6">
        {reg ? (
          <div>
            <p className="text-[12px] font-semibold tracking-[0.18em] text-copper uppercase">Register your business · 2 of 3</p>
            <p className="font-serif text-[26px] text-ink">Where are you?</p>
            <div className="relative mt-3 h-[220px] overflow-hidden rounded-2xl border border-ink/10 bg-[#e9ece6]">
              <svg viewBox="0 0 640 220" className="absolute inset-0 size-full">
                <path d="M0 160 C 160 120 300 190 460 150 S 600 110 640 130 V220 H0Z" fill="#e2dccd" />
                <path d="M40 40 C 200 120 360 90 600 190" stroke="#fbfbf9" strokeWidth="9" fill="none" />
              </svg>
              <svg width="34" height="44" viewBox="0 0 34 44" className="absolute" style={{ left: 260 - 17, top: 112 - 44 - (1 - pin) * 60, opacity: pin }}>
                <path d="M17 43C17 43 32 27 32 16A15 15 0 0 0 2 16C2 27 17 43 17 43Z" fill="#471d30" stroke="#f3f3ef" strokeWidth="2" />
                <circle cx="17" cy="16" r="5.5" fill="#f3f3ef" />
              </svg>
            </div>
            <p className="mt-2 text-[14px] text-ink/65" style={{ opacity: pin }}>📍 Pinned near Liwa. Drag the pin to adjust.</p>
            <p className="mt-3 text-[14px] font-medium text-ink">Phone number</p>
            <div className="mt-1 h-11 rounded-xl border border-ink/20 bg-white px-4 text-[17px] leading-[44px] text-ink">{phone.slice(0, typed)}</div>
          </div>
        ) : (
          <div style={{ opacity: seg(p, 3, 3.5) }}>
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-xl bg-garnet font-serif text-[20px] text-paper">US</span>
              <span>
                <span className="block text-[12px] font-semibold tracking-[0.18em] text-copper uppercase">Business workspace</span>
                <span className="font-serif text-[26px] text-ink">Umm Salem Kitchen</span>
              </span>
            </div>
            <div className="mt-5 flex items-center gap-4 rounded-2xl border border-ink/10 bg-white p-4">
              <span className="grid size-11 place-items-center rounded-full bg-secondary text-[14px] font-semibold text-ink">LA</span>
              <span className="flex-1">
                <span className="block text-[17px] font-medium text-ink">Layla A. · 5 travellers</span>
                <span className="text-[14px] text-ink/60">5 × Chicken machboos · pickup in Liwa</span>
              </span>
              <span className="rounded-full bg-ink px-3 py-1 text-[13px] text-paper">{s2 ? "Ready" : s1 ? "Preparing" : "Received"}</span>
              <span className="rounded-full bg-garnet px-4 py-2 text-[14px] font-medium text-paper">{s2 ? "Mark collected" : s1 ? "Mark ready" : "Start preparing"}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[
                ["In stock", `${s1 ? 15 : 20} meals`],
                ["Customers", "38"],
                ["Rating", "4.9 ★"],
              ].map(([l, v]) => (
                <div key={l} className="rounded-2xl bg-secondary/70 px-4 py-3">
                  <p className="text-[13px] text-ink/60">{l}</p>
                  <p className="font-serif text-[24px] text-ink">{v}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Focus>
      <Caption p={p} n={8} title="Built for local businesses" body="Sign up with your spot on the map, then manage stock, customers and orders." />
      <Cursor {...c} down={clicked(p, 0.8) || clicked(p, 4.4) || clicked(p, 6.1)} />
    </>
  );
}

function Outro({ p }: { p: number }) {
  const k1 = seg(p, 0.2, 1);
  const k2 = seg(p, 0.6, 1.4);
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      <div className="absolute inset-0 bg-cover bg-center opacity-35" style={{ backgroundImage: "url(/img/photos/forts.jpg)", transform: `scale(${1.15 - seg(p, 0, 5) * 0.1})` }} />
      <div className="absolute inset-0 bg-gradient-to-t from-garnet/80 to-ink/40" />
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <LogoMark tone="light" className="mx-auto size-20" />
          <p className="mt-8 text-[64px] leading-none font-semibold text-paper" style={{ opacity: k1, transform: `translateY(${(1 - k1) * 24}px)` }}>
            Your day in Al Dhafra,
          </p>
          <p className="relative mx-auto mt-2 inline-block font-serif text-[84px] text-opal italic" style={{ opacity: k2, transform: `translateY(${(1 - k2) * 24}px)` }}>
            planned.
            <Underline p={p} a={1.3} b={2.2} width={300} />
          </p>
          <p className="mt-10 text-[22px] text-paper/80" style={{ opacity: seg(p, 2, 2.8) }}>
            Start with one place you want to see →
          </p>
        </div>
      </div>
    </div>
  );
}

const SCENES = [Intro, Ask, PlanScene, DiscoverScene, SuppliesScene, BookScene, TrackScene, WhatsOnScene, BusinessScene, Outro];

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */

export type FilmHandle = { playFrom: (chapter: ChapterId) => void };
export type ChapterId = (typeof CHAPTERS)[number]["id"];

export function AppFilm({
  className,
  chapters = true,
  onChapterChange,
  ref,
}: {
  className?: string;
  /** Show the chapter chips under the player (hide when the page lists the steps itself). */
  chapters?: boolean;
  onChapterChange?: (id: ChapterId) => void;
  ref?: React.Ref<FilmHandle>;
}) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [scale, setScale] = useState(0.5);
  const box = useRef<HTMLDivElement>(null);
  const userPaused = useRef(false);
  const last = useRef<number | null>(null);

  // Fit the 1280×720 stage to the player width.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e!.contentRect.width / 1280));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Autoplay while visible (unless the visitor paused or prefers reduced motion).
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e!.isIntersecting) setPlaying(false);
        else if (!userPaused.current && !reduce) setPlaying(true);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) {
      last.current = null;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      const dt = last.current == null ? 0 : (now - last.current) / 1000;
      last.current = now;
      setT((v) => (v + dt >= TOTAL ? 0 : v + dt));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggle = useCallback(() => {
    setPlaying((v) => {
      userPaused.current = v;
      return !v;
    });
  }, []);

  const seek = (s: number) => setT(clamp(s, 0, TOTAL - 0.01));
  const idx = CHAPTERS.findIndex((c) => t >= c.start && t < c.end);
  const chapter = CHAPTERS[Math.max(0, idx)]!;

  useImperativeHandle(ref, () => ({
    playFrom: (id) => {
      const c = CHAPTERS.find((x) => x.id === id);
      if (!c) return;
      setT(c.start + 0.01);
      userPaused.current = false;
      setPlaying(true);
    },
  }));

  const notify = useRef(onChapterChange);
  useEffect(() => {
    notify.current = onChapterChange;
  });
  useEffect(() => {
    notify.current?.(chapter.id);
  }, [chapter.id]);

  return (
    <div className={cn("space-y-4", className)}>
      <div
        ref={box}
        role="region"
        aria-roledescription="video"
        aria-label={`How RIHLA works, ${chapter.label}`}
        className="group relative aspect-video w-full overflow-hidden rounded-[28px] bg-[#f3f3ef] shadow-[0_30px_80px_-30px_rgba(18,55,67,0.5)] ring-1 ring-ink/10 sm:rounded-[36px]"
      >
        <div className="absolute top-0 left-0 h-[720px] w-[1280px] origin-top-left overflow-hidden" style={{ transform: `scale(${scale})` }}>
          {CHAPTERS.map((c, i) => {
            const S = SCENES[i]!;
            const fade = Math.min(clamp((t - c.start) / 0.5), clamp((c.end - t) / 0.5));
            if (t < c.start - 0.01 || t >= c.end) return null;
            return (
              <div key={c.id} className="absolute inset-0" style={{ opacity: i === 0 && t < 0.5 ? 1 : fade }}>
                <S p={t - c.start} />
              </div>
            );
          })}
        </div>

        {/* Tap the picture to pause */}
        {playing && <button onClick={toggle} aria-label="Pause the walkthrough" className="absolute inset-0 z-40 cursor-pointer" />}

        {/* Big play button when paused */}
        {!playing && (
          <button
            onClick={toggle}
            aria-label="Play the walkthrough"
            className="absolute inset-0 z-40 grid place-items-center bg-ink/10 transition-colors hover:bg-ink/15"
          >
            <span className="grid size-16 place-items-center rounded-full bg-garnet text-paper shadow-xl sm:size-20">
              <Play className="size-7 translate-x-0.5 fill-current sm:size-8" />
            </span>
          </button>
        )}

        {/* Controls */}
        <div className="absolute inset-x-3 bottom-3 z-50 flex translate-y-2 items-center gap-3 rounded-full bg-ink/75 px-3 py-2 text-paper opacity-0 backdrop-blur transition-all duration-300 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 sm:inset-x-5 sm:bottom-5">
          <button onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="grid size-8 place-items-center rounded-full hover:bg-paper/15">
            {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
          </button>
          <div className="relative h-1.5 flex-1">
            <div className="absolute inset-0 flex gap-0.5 overflow-hidden rounded-full">
              {CHAPTERS.map((c) => (
                <span key={c.id} className="relative h-full bg-paper/25" style={{ flex: c.end - c.start }}>
                  <span className="absolute inset-y-0 left-0 bg-paper" style={{ width: `${clamp((t - c.start) / (c.end - c.start)) * 100}%` }} />
                </span>
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={TOTAL}
              step={0.1}
              value={t}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek"
              aria-valuetext={`${fmt(t)} of ${fmt(TOTAL)}, ${chapter.label}`}
              className="absolute -inset-y-2 inset-x-0 w-full cursor-pointer opacity-0"
            />
          </div>
          <span className="w-20 text-right text-xs tabular-nums text-paper/80">
            {fmt(t)} / {fmt(TOTAL)}
          </span>
          <button onClick={() => seek(0)} aria-label="Restart" className="hidden size-8 place-items-center rounded-full hover:bg-paper/15 sm:grid">
            <RotateCcw className="size-4" />
          </button>
        </div>
      </div>

      {/* Chapters */}
      <ol hidden={!chapters} className="flex gap-2 overflow-x-auto pb-1" aria-label="Chapters">
        {CHAPTERS.map((c, i) => (
          <li key={c.id}>
            <button
              onClick={() => {
                seek(c.start + 0.01);
                userPaused.current = false;
                setPlaying(true);
              }}
              aria-current={i === idx ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors",
                i === idx ? "border-garnet bg-garnet text-paper" : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <span className="text-xs tabular-nums opacity-70">{fmt(c.start)}</span> {c.label}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
