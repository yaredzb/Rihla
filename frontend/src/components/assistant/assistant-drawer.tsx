"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarPlus,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  RotateCcw,
  Sparkles,
  Wrench,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AskComposer } from "@/components/ask-composer";
import { LogoMark } from "@/components/brand/logo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { aed, duration } from "@/lib/format";
import { assistantExamples } from "@/lib/trip";
import type { AssistantReply } from "@/lib/types";
import { cn } from "@/lib/utils";
import { type ChatTurn, useAssistant } from "@/providers/assistant-provider";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

type AssistantTurn = Extract<ChatTurn, { role: "assistant" }>;

const toolLabels: Record<string, string> = {
  find_stops: "Searched the local catalogue",
  preview_trip: "Calculated a trip with the planner",
  draft_reminder: "Drafted a calendar reminder",
};

function downloadIcs(r: NonNullable<AssistantReply["reminder"]>) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const start = new Date(r.utc);
  const end = new Date(start.getTime() + 30 * 60000);
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RIHLA//Demo//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@rihla.local`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${r.title.replace(/[,;\\]/g, " ")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "rihla-reminder.ics" });
  a.click();
  URL.revokeObjectURL(url);
}

function Proposal({ turn }: { turn: AssistantTurn }) {
  const { result } = turn;
  const { update } = useTrip();
  const { markApplied, setOpen } = useAssistant();
  const router = useRouter();
  const s = result.summary;
  if (!result.proposal || !s) return null;

  return (
    <div className="mt-3 overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-2 bg-ink px-4 py-3 text-paper">
        <p className="font-serif text-lg">Proposed trip</p>
        {turn.applied ? (
          <Badge className="bg-opal text-ink">
            <Check className="size-3" /> In your trip
          </Badge>
        ) : (
          <Badge variant="outline" className="border-paper/30 text-paper/80">
            Not applied yet
          </Badge>
        )}
      </div>
      <dl className="grid grid-cols-3 divide-x border-b text-center">
        {[
          ["Total", aed(Math.round(s.total_aed * 100))],
          ["Duration", duration(s.minutes)],
          ["Local spend", aed(Math.round(s.local_aed * 100))],
        ].map(([k, v]) => (
          <div key={k} className="px-2 py-3">
            <dt className="text-[11px] tracking-wide text-muted-foreground uppercase">{k}</dt>
            <dd className="mt-0.5 font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="space-y-3 p-4 text-sm">
        {s.stops.length > 0 && (
          <ol className="space-y-1.5">
            {s.stops.map((name, i) => (
              <li key={name} className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-full bg-garnet text-[10px] font-semibold text-paper">
                  {i + 1}
                </span>
                {name}
              </li>
            ))}
          </ol>
        )}
        {s.basket.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {s.basket.map((b) => (
              <Badge key={b} variant="secondary" className="font-normal">
                {b}
              </Badge>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">Route · {s.towns.join(" → ")}</p>
      </div>
      <div className="flex gap-2 border-t bg-muted/40 p-3">
        {turn.applied ? (
          <Button
            className="flex-1"
            onClick={() => {
              setOpen(false);
              router.push("/trip");
            }}
          >
            Review in My trip
          </Button>
        ) : (
          <Button
            className="flex-1"
            onClick={() => {
              update(result.proposal!);
              markApplied(turn.id);
              toast.success("Proposal applied to your trip");
            }}
          >
            <Check /> Apply to my trip
          </Button>
        )}
      </div>
    </div>
  );
}

function AssistantMessage({ turn }: { turn: AssistantTurn }) {
  const r = turn.result;
  const { setOpen } = useAssistant();
  return (
    <div className="flex gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-garnet/10">
        <LogoMark className="h-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="leading-relaxed">{turn.content}</p>

        {r.suggestions.length > 0 && (
          <ul className="mt-3 space-y-2">
            {r.suggestions.map((sug) => (
              <li key={`${sug.type}-${sug.id}`}>
                <Link
                  onClick={() => setOpen(false)}
                  href={sug.type === "place" ? `/places/${sug.id}` : `/businesses/${sug.id}`}
                  className="flex items-start gap-2.5 rounded-lg border bg-card p-3 text-sm transition-colors hover:border-garnet/40"
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-copper" />
                  <span>
                    <span className="font-medium">{sug.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {sug.type === "business" ? "Local business" : "Place"} · {sug.town} · {sug.reason}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Proposal turn={turn} />

        {r.reminder && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-sm">
            <div>
              <p className="font-medium">{r.reminder.title}</p>
              <p className="text-muted-foreground">{r.reminder.local.replace("T", " at ")} (Dubai time)</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => downloadIcs(r.reminder!)}>
              <CalendarPlus /> Add to calendar
            </Button>
          </div>
        )}

        {r.tools.length > 0 && (
          <Accordion className="mt-1">
            <AccordionItem value="tools" className="border-none">
              <AccordionTrigger className="py-1.5 text-xs text-muted-foreground hover:no-underline">
                <span className="flex items-center gap-1.5">
                  <Wrench className="size-3" /> How I worked this out
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {r.tools.map((t, i) => (
                    <li key={i} className="flex items-center gap-1.5">
                      {t.ok ? <CheckCircle2 className="size-3.5 text-emerald-700" /> : <XCircle className="size-3.5 text-destructive" />}
                      {toolLabels[t.name] ?? t.name}
                    </li>
                  ))}
                  <li className="pt-1">Model: {r.model} (runs locally)</li>
                </ul>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </div>
    </div>
  );
}

export function AssistantDrawer() {
  const { turns, pending, error, send, reset, open, setOpen } = useAssistant();
  const { trip } = useTrip();
  const { state } = useData();
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) window.setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
  }, [turns.length, pending, open]);

  async function submit(text: string) {
    setDraft(text);
    if (await send(text)) setDraft("");
  }

  const firstStop = trip.stops[0] ? state?.places[trip.stops[0]]?.name : undefined;

  return (
    <>
      {/* Floating action button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open the RIHLA AI agent"
        className={cn(
          "group fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-2.5 rounded-full bg-garnet py-3 pr-5 pl-3.5 text-paper shadow-xl shadow-garnet/30 ring-1 ring-paper/10 transition-all hover:-translate-y-0.5 hover:shadow-2xl md:right-6 md:bottom-6",
          open && "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        <span className="relative grid size-8 place-items-center rounded-full bg-paper/10">
          <Sparkles className="size-4.5" />
          {pending && <span className="absolute inset-0 animate-ping rounded-full bg-paper/30" />}
        </span>
        <span className="flex flex-col items-start leading-none"><span className="text-[10px] font-medium tracking-[0.14em] text-paper/70 uppercase">AI agent</span><span className="mt-0.5 text-sm font-medium">Ask RIHLA</span></span>
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[460px]"
        >
          <header className="flex items-center gap-3 border-b bg-ink px-5 py-4 pr-14 text-paper">
            <LogoMark tone="light" className="h-8" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="font-serif text-xl font-medium text-paper">RIHLA agent</SheetTitle>
              <SheetDescription className="text-xs text-paper/70">
                Plans with the real route planner. Nothing changes until you apply it.
              </SheetDescription>
            </div>
            {turns.length > 0 && (
              <Button variant="ghost" size="icon-sm" onClick={reset} aria-label="Start a new chat" className="text-paper hover:bg-paper/10 hover:text-paper">
                <RotateCcw />
              </Button>
            )}
          </header>

          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6">
            {turns.length === 0 && !pending && (
              <div>
                <p className="font-serif text-2xl leading-snug">
                  Marhaba. Where would you like to go{firstStop ? ` after ${firstStop}` : ""}?
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Tell me a place, who&apos;s coming and your budget. I&apos;ll calculate a route with local stops and
                  pickups.
                </p>
                <p className="mt-6 text-xs font-medium tracking-wide text-muted-foreground uppercase">Try asking</p>
                <ul className="mt-2 space-y-2">
                  {assistantExamples.map((ex) => (
                    <li key={ex}>
                      <button
                        onClick={() => submit(ex)}
                        className="w-full rounded-lg border bg-card p-3 text-left text-sm transition-colors hover:border-garnet/40 hover:bg-secondary/50"
                      >
                        {ex}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {turns.map((t) =>
              t.role === "user" ? (
                <div key={t.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-garnet px-4 py-2.5 text-sm leading-relaxed text-paper">
                    {t.content}
                  </p>
                </div>
              ) : (
                <AssistantMessage key={t.id} turn={t} />
              ),
            )}

            {pending && (
              <div className="flex items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
                <span className="grid size-8 place-items-center rounded-full bg-garnet/10 text-garnet">
                  <Loader2 className="size-4 animate-spin" />
                </span>
                Checking routes and suppliers… this can take up to a minute.
              </div>
            )}

            {error && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div className="flex-1">
                  <p className="font-medium text-destructive">I couldn&apos;t answer that</p>
                  <p className="mt-0.5 text-muted-foreground">{error}</p>
                </div>
                <Button size="sm" variant="outline" disabled={!draft || pending} onClick={() => submit(draft)}>
                  Retry
                </Button>
              </div>
            )}
            <div ref={end} />
          </div>

          <div className="border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <AskComposer
              value={draft}
              onChange={setDraft}
              onSubmit={submit}
              pending={pending}
              placeholder="Ask for a plan, a change, or nearby ideas…"
              className="shadow-none"
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
