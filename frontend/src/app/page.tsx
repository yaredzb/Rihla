"use client";

import { useRef, useState } from "react";

import Link from "next/link";
import { RegionCalendar } from "@/components/calendar/region-calendar";
import { AgentShowcase } from "@/components/explore/agent-showcase";
import { FamilyBusinesses } from "@/components/explore/family-businesses";
import { PlacesSlideshow } from "@/components/explore/places-slideshow";
import { AppFilm, type ChapterId, type FilmHandle } from "@/components/film/app-film";
import { ArrowDown, ArrowRight, Map, MapPinned, Sparkles, Store } from "lucide-react";
import { AskComposer } from "@/components/ask-composer";
import { LoadSampleButton } from "@/components/load-sample";
import { PlaceImage } from "@/components/place-image";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { aed } from "@/lib/format";
import { photos } from "@/lib/photos";
import { assistantExamples, sampleTrip } from "@/lib/trip";
import { cn } from "@/lib/utils";
import { useAssistant } from "@/providers/assistant-provider";
import { useData } from "@/providers/data-provider";

const steps: { n: string; title: string; body: string; chapters: ChapterId[]; href: string; cta: string }[] = [
  {
    n: "01",
    title: "Ask, or pick a place",
    body: "Tell RIHLA what you'd like to see, or browse forts, groves, dunes and the coast on the map.",
    chapters: ["intro", "ask", "plan"],
    href: "/discover",
    cta: "Open the map",
  },
  {
    n: "02",
    title: "Build a real day around it",
    body: "Add what pairs well — kitchens, farms and makers. Then RIHLA suggests what to bring, or type what you want.",
    chapters: ["discover", "supplies"],
    href: "/trip",
    cta: "Start my trip",
  },
  {
    n: "03",
    title: "Book, follow and rate",
    body: "Book in one step, follow each supplier as they prepare it, rate where you went, and catch what's on.",
    chapters: ["book", "track", "whatson", "outro"],
    href: "/bookings",
    cta: "See my bookings",
  },
  {
    n: "04",
    title: "Run a local business?",
    body: "Pin yourself on the map, manage stock and customers, and prepare orders.",
    chapters: ["business"],
    href: "/business/register",
    cta: "Register",
  },
];


export default function HomePage() {
  const { ask } = useAssistant();
  const { state } = useData();
  const film = useRef<FilmHandle>(null);
  const [chapter, setChapter] = useState<ChapterId>("intro");


  return (
    <>
      {/* ------------------------------------------------------------ */}
      {/* Hero: full-height photo, the assistant at the centre          */}
      {/* ------------------------------------------------------------ */}
      <section className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden">
        <div
          role="img"
          aria-label={photos.forts!.title}
          className="absolute inset-0 -z-20 animate-[heroZoom_30s_ease-out_both] bg-cover bg-center"
          style={{ backgroundImage: "url(/img/photos/forts.jpg)" }}
        />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(18,55,67,0.35),rgba(18,55,67,0.8))]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/50 via-transparent to-garnet/60" />

        <div className="mx-auto w-full max-w-3xl px-4 pt-24 pb-28 text-center text-paper sm:px-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-paper/25 bg-paper/10 px-4 py-1.5 text-xs tracking-[0.2em] uppercase backdrop-blur">
            <Sparkles className="size-3.5" /> Your AI travel agent for Al Dhafra
          </p>
          <h1 className="mt-6 font-serif text-5xl leading-[1.02] font-medium sm:text-7xl">
            Where will <em className="font-normal text-opal">Al Dhafra</em> take you?
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-paper/80">
            Tell RIHLA one place you want to see. It plans the route, adds the family businesses along the way and
            shows what your day will cost.
          </p>

          <AskComposer onSubmit={ask} tone="hero" className="mx-auto mt-10 max-w-2xl text-left text-foreground" autoFocus={false} />

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {assistantExamples.slice(0, 3).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => ask(ex)}
                className="max-w-xs truncate rounded-full border border-paper/25 bg-paper/10 px-3.5 py-1.5 text-xs text-paper/90 backdrop-blur transition-colors hover:bg-paper/20"
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href="/discover" className={cn(buttonVariants({ size: "lg" }), "rounded-full bg-paper px-6 text-garnet hover:bg-paper/90")}>
              <Map /> Explore the map
            </Link>
            <a href="#sample" className={cn(buttonVariants({ size: "lg", variant: "ghost" }), "rounded-full px-6 text-paper hover:bg-paper/10 hover:text-paper")}>
              See a sample day <ArrowRight />
            </a>
          </div>
        </div>

        <a href="#how" aria-label="Scroll to how RIHLA works" className="absolute bottom-8 left-1/2 -translate-x-1/2 text-paper/70 hover:text-paper">
          <ArrowDown className="size-5 animate-bounce" />
        </a>
        <a
          href={photos.forts!.url}
          target="_blank"
          rel="noreferrer"
          className="absolute right-3 bottom-3 rounded bg-black/40 px-2 py-0.5 text-[10px] text-paper/70 hover:text-paper"
        >
          Photo: {photos.forts!.author} · {photos.forts!.license}
        </a>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Introduction: three steps, each with a video and an action    */}
      {/* ------------------------------------------------------------ */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-24 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-12">
          <div>
            <p className="text-xs font-medium tracking-[0.25em] text-copper uppercase">How RIHLA works</p>
            <h2 className="mt-3 text-4xl sm:text-5xl">From one place to a whole day out</h2>
            <p className="mt-3 text-muted-foreground">Watch it in under a minute. Select a step to jump to it.</p>
            <ol className="mt-6 space-y-1">
              {steps.map((s) => {
                const active = s.chapters.includes(chapter);
                return (
                  <li
                    key={s.n}
                    className={cn("rounded-2xl border transition-colors", active ? "border-garnet/20 bg-card shadow-sm" : "border-transparent hover:bg-card/60")}
                  >
                    <button
                      onClick={() => film.current?.playFrom(s.chapters[s.n === "01" ? 1 : 0]!)}
                      aria-expanded={active}
                      className="flex w-full items-baseline gap-4 px-4 py-3 text-left"
                    >
                      <span className={cn("font-serif text-xl transition-colors", active ? "text-garnet" : "text-copper/60")}>{s.n}</span>
                      <span className="font-serif text-xl">{s.title}</span>
                    </button>
                    <div className={cn("grid transition-[grid-template-rows] duration-300", active ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                      <div className="overflow-hidden">
                        <p className="px-4 pl-[3.6rem] text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                        <Link
                          href={s.href}
                          tabIndex={active ? 0 : -1}
                          className="mt-2 mb-3.5 ml-[3.6rem] inline-flex items-center gap-1.5 text-sm font-medium text-garnet hover:underline underline-offset-4"
                        >
                          {s.cta} <ArrowRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <AppFilm ref={film} chapters={false} onChapterChange={setChapter} />
        </div>
      </section>

      {/* Every place, as a filterable slideshow */}
      <AgentShowcase />

      <PlacesSlideshow />

      <FamilyBusinesses />

      {/* Sample itinerary */}
      <section id="sample" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-28 sm:px-6">
        <div className="grid overflow-hidden rounded-3xl bg-garnet text-paper lg:grid-cols-[1.1fr_1fr]">
          <div className="p-8 sm:p-12">
            <Badge className="bg-paper/15 text-paper">Sample itinerary</Badge>
            <h2 className="mt-5 text-4xl">Three days in Liwa for five</h2>
            <p className="mt-4 max-w-lg text-paper/75">
              Two oasis stops, a family tent, dates, water and home-cooked machboos from local suppliers. Open it, change
              anything, then plan the route.
            </p>
            <ol className="mt-8 space-y-3">
              {sampleTrip.stops.map((id, i) => {
                const p = state?.places[id];
                return (
                  <li key={id} className="flex items-center gap-3">
                    <span className="grid size-8 place-items-center rounded-full bg-paper text-sm font-semibold text-garnet">{i + 1}</span>
                    <span className="font-serif text-xl">{p?.name ?? id}</span>
                    <span className="text-sm text-paper/60">{p ? state?.towns[p.town] : ""}</span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-6 flex flex-wrap gap-2">
              {sampleTrip.lines.map((l) => (
                <span key={l.item} className="rounded-full border border-paper/20 px-3 py-1 text-xs text-paper/80">
                  {l.qty} × {state?.products[l.item]?.name ?? l.item}
                </span>
              ))}
              <span className="rounded-full border border-paper/20 px-3 py-1 text-xs text-paper/80">Budget {aed(sampleTrip.budget)}</span>
            </div>
            <div className="mt-10 flex flex-wrap gap-3 [&_button]:rounded-full [&_button]:bg-paper [&_button]:text-garnet [&_button:hover]:bg-paper/90">
              <LoadSampleButton>
                <MapPinned /> Open in My trip
              </LoadSampleButton>
              <button
                type="button"
                onClick={() => ask(assistantExamples[0]!)}
                className={cn(buttonVariants({ size: "default" }), "!bg-transparent !text-paper ring-1 ring-paper/30 hover:!bg-paper/10")}
              >
                <Sparkles /> Ask RIHLA to plan it
              </button>
            </div>
          </div>
          <div className="grid min-h-72 grid-cols-2 gap-1.5 p-1.5">
            <PlaceImage pic={state?.places.farm?.pic ?? 2} label="Date palm grove" className="h-full min-h-44 rounded-2xl" />
            <PlaceImage pic={state?.places.fort?.pic ?? 1} label="Liwa heritage walk" className="h-full min-h-44 rounded-2xl" />
            <PlaceImage pic="sadu" label="Sadu weaving" className="col-span-2 h-full min-h-44 rounded-2xl" />
          </div>
        </div>
      </section>

      {/* Regional calendar */}
      <RegionCalendar />

    </>
  );
}
