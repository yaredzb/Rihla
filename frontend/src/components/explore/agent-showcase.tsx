"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, BellRing, Check, Loader2, Route, Search, ShieldCheck, Sparkles, Store } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { useAssistant } from "@/providers/assistant-provider";

/** What the agent can really do — these map to its tools (find_stops, preview_trip, draft_reminder). */
const SKILLS = [
  { icon: Search, title: "Finds places and family businesses", body: "Searches every published place and local supplier for what you describe." },
  { icon: Route, title: "Prices your day with the real planner", body: "Runs the same route solver as My trip: order, timing, pickups and total cost." },
  { icon: Store, title: "Checks stock and your budget", body: "Only proposes suppliers who can fill the order, and tells you if it goes over." },
  { icon: BellRing, title: "Drafts reminders", body: "Pickup times and festival dates, ready to add to your own calendar." },
];

const PROMPT = "A Liwa day for five — dates and a home-cooked lunch, under AED 800";
const TRACE = [
  { tool: "find_stops", doing: "Searching “dates, lunch, Liwa”", done: "6 matches · 3 family-run businesses" },
  { tool: "preview_trip", doing: "Solving the route for 5 travellers", done: "3 stops · 6 h 40 m · pickup in Liwa" },
  { tool: "stock check", doing: "Checking Liwa Palm Grove and Umm Salem Kitchen", done: "In stock · ready by 12:30" },
  { tool: "budget", doing: "Comparing with your AED 800 limit", done: "AED 712 · AED 88 under budget" },
];
const STEP_MS = 1300;

/** A looping "agent at work" trace, started when it scrolls into view. */
function AgentConsole() {
  const box = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e!.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!on) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTick(99);
      return;
    }
    const t = window.setInterval(() => setTick((v) => (v >= TRACE.length * 2 + 5 ? 0 : v + 1)), STEP_MS / 2);
    return () => window.clearInterval(t);
  }, [on]);

  // tick: 0 prompt typed, then each step takes two ticks (running → done), then the proposal.
  const stepState = (i: number) => (tick >= 2 + i * 2 + 1 ? "done" : tick >= 2 + i * 2 ? "run" : "wait");
  const ready = tick >= 2 + TRACE.length * 2;

  return (
    <div ref={box} className="relative">
      <div className="pointer-events-none absolute -inset-8 -z-10 rounded-[48px] bg-[radial-gradient(closest-side,rgba(196,218,221,0.25),transparent)]" />
      <div className="overflow-hidden rounded-[28px] border border-paper/10 bg-[#0d2a33] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.6)]">
        <div className="flex items-center gap-2 border-b border-paper/10 px-5 py-3.5">
          <LogoMark tone="light" className="size-6" />
          <span className="text-sm font-medium text-paper">RIHLA agent</span>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-opal">
            <span className={cn("size-1.5 rounded-full bg-opal", !ready && "animate-pulse")} /> {ready ? "Done" : "Working"}
          </span>
        </div>

        <div className="space-y-4 p-5">
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-garnet px-4 py-2.5 text-sm text-paper">{PROMPT}</p>

          <ol className="space-y-2" aria-label="What the agent did">
            {TRACE.map((s, i) => {
              const st = stepState(i);
              return (
                <li
                  key={s.tool}
                  className={cn(
                    "flex items-start gap-3 rounded-xl px-3 py-2.5 transition-all duration-500",
                    st === "wait" ? "opacity-25" : "bg-paper/[0.04] opacity-100",
                  )}
                >
                  <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", st === "done" ? "bg-opal text-ink" : "border border-paper/30")}>
                    {st === "done" ? <Check className="size-3" /> : st === "run" ? <Loader2 className="size-3 animate-spin text-opal" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[11px] tracking-wide text-copper">{s.tool}</span>
                    <span className="block text-sm text-paper/85">{st === "done" ? s.done : s.doing}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <div
            className={cn("rounded-2xl bg-paper p-4 text-ink transition-all duration-500", ready ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}
            aria-hidden={!ready}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-lg">Your Liwa day</span>
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">Proposal</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">Date palm grove → lunch at Umm Salem Kitchen → Liwa forts</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-sm">
                <b>AED 712</b> · 6 h 40 m
              </span>
              <span className="rounded-full bg-garnet px-3.5 py-1.5 text-xs font-medium text-paper">Apply to my trip</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AgentShowcase() {
  const { ask, setOpen } = useAssistant();
  return (
    <section id="agent" aria-labelledby="agent-title" className="scroll-mt-20 px-4 pt-28 sm:px-6">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[36px] bg-ink px-6 py-14 text-paper sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-garnet/40 blur-3xl" />
        <div className="relative grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/10 px-3 py-1 text-xs font-medium tracking-wide text-opal">
              <Sparkles className="size-3.5" /> AI travel agent
            </span>
            <h2 id="agent-title" className="mt-5 text-4xl leading-tight text-paper sm:text-5xl">
              An agent that does the planning, not just the talking.
            </h2>
            <p className="mt-4 max-w-lg text-lg text-paper/70">
              Describe your day in your own words. The RIHLA agent searches, prices and checks it with the same tools the app uses — then hands you a plan to approve.
            </p>

            <ul className="mt-8 grid gap-5 sm:grid-cols-2">
              {SKILLS.map((s) => (
                <li key={s.title} className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-paper/10 text-opal">
                    <s.icon className="size-[18px]" />
                  </span>
                  <span>
                    <span className="block font-medium text-paper">{s.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-paper/60">{s.body}</span>
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-8 flex items-center gap-2 text-sm text-paper/70">
              <ShieldCheck className="size-4 text-opal" /> You stay in control: nothing changes or gets booked until you press Apply.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => ask(PROMPT)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-sm font-medium text-garnet transition-colors hover:bg-paper/90"
              >
                <Sparkles className="size-4" /> Try this request
              </button>
              <button
                onClick={() => setOpen(true)}
                className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-paper ring-1 ring-paper/30 transition-colors hover:bg-paper/10"
              >
                Ask your own <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
          <AgentConsole />
        </div>
      </div>
    </section>
  );
}
