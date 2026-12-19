"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { useAssistant } from "@/providers/assistant-provider";

/** What the agent really does — each maps to one of its tools (find_stops, preview_trip, draft_reminder). */
const DOES = ["Finds places and family businesses", "Prices your route with the trip planner", "Drafts pickup and event reminders"];
const TRY = ["A Liwa day for five with dates and lunch, under AED 800", "Somewhere quiet on the coast, then local food"];

export function AgentShowcase() {
  const { ask, setOpen } = useAssistant();
  return (
    <section id="agent" aria-labelledby="agent-title" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-28 sm:px-6">
      <div className="grid gap-8 rounded-[32px] border bg-opal/25 p-6 sm:p-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium tracking-[0.25em] text-copper uppercase">
            <Sparkles className="size-3.5" /> AI agent
          </p>
          <h2 id="agent-title" className="mt-3 text-3xl sm:text-4xl">
            Ask RIHLA to plan it for you
          </h2>
          <p className="mt-3 max-w-lg text-muted-foreground">
            Describe your day in your own words. The agent puts a plan together, and nothing changes in your trip until you apply it.
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {DOES.map((d) => (
              <li key={d} className="rounded-full bg-card px-3 py-1.5 text-sm ring-1 ring-border">
                {d}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Try asking</p>
          {TRY.map((t) => (
            <button
              key={t}
              onClick={() => ask(t)}
              className="group flex w-full items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3.5 text-left ring-1 ring-border transition-colors hover:ring-garnet"
            >
              <span>“{t}”</span>
              <ArrowRight className="size-4 shrink-0 text-garnet transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
          <button onClick={() => setOpen(true)} className="pt-2 text-sm font-medium text-garnet hover:underline underline-offset-4">
            Or ask your own →
          </button>
        </div>
      </div>
    </section>
  );
}
