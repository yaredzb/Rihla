"use client";

import { use } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Accessibility, ArrowLeft, CalendarDays, Clock, Layers, Lightbulb, MapPin, Wallet } from "lucide-react";
import { RateButton, RatingSummary, ReviewSection } from "@/components/listing/reviews";
import { AddStopButton } from "@/components/place-card";
import { PairsWell } from "@/components/pairs-well";
import { PlaceImage } from "@/components/place-image";
import { RouteMap } from "@/components/route-map";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { aed, duration } from "@/lib/format";
import { useData } from "@/providers/data-provider";

export default function PlacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { state, loading, town } = useData();

  if (loading || !state) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
        <Skeleton className="aspect-[21/9] w-full rounded-2xl" />
        <Skeleton className="h-10 w-80" />
      </div>
    );
  }
  const place = state.places[id];
  if (!place) notFound();

  const events = state.events.filter((e) => e.place === id);
  const facts = [
    { icon: Clock, label: "Typical visit", value: duration(place.minutes) },
    { icon: Wallet, label: "Entry", value: place.price ? `${aed(place.price)} per person` : "Free" },
    { icon: CalendarDays, label: "Best time", value: place.best },
    { icon: Accessibility, label: "Access", value: place.accessible ? "Step-free" : "Uneven ground" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <Link href="/#places" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All places
      </Link>

      <PlaceImage pic={place.pic} label={place.name} ar={place.ar} className="mt-4 aspect-[16/9] w-full rounded-2xl sm:aspect-[21/9]" />

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-10">
          <header>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="secondary">{place.kind}</Badge>
              <span className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="size-3.5" /> {town(place.town)} · {place.region}
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{place.name}</h1>
            <p className="mt-1 text-lg text-muted-foreground">
              {place.subtitle} ·{" "}
              <span lang="ar" dir="rtl">
                {place.ar}
              </span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <RatingSummary target={`place:${id}`} />
              <RateButton target={`place:${id}`} name={place.name} size="sm" />
            </div>
            <p className="mt-5 max-w-2xl text-[17px] leading-relaxed">{place.description}</p>
          </header>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <f.icon className="size-3.5" /> {f.label}
                </dt>
                <dd className="mt-1 text-sm font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>

          {place.tip && (
            <p className="flex gap-3 rounded-xl bg-accent/60 p-4 text-sm text-accent-foreground">
              <Lightbulb className="mt-0.5 size-4 shrink-0" /> {place.tip}
            </p>
          )}

          {events.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold">Seasonal events here</h2>
              <ul className="mt-4 space-y-3">
                {events.map((e) => (
                  <li key={e.id} className="rounded-xl border bg-card p-4">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {e.name}
                      {e.confirmed && <Badge variant="outline">Confirmed dates</Badge>}
                    </p>
                    <p className="text-sm text-muted-foreground">{e.when}</p>
                    <p className="mt-1.5 text-sm">{e.detail}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <PairsWell target={`place:${id}`} kind={place.kind} name={place.name} />

          <Separator />
          <ReviewSection target={`place:${id}`} name={place.name} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">Plan a day around this place</p>
            <div className="mt-4 flex flex-col gap-2">
              <AddStopButton place={place} size="lg" />
              <Link href="/discover" className={buttonVariants({ variant: "outline", size: "lg" })}>
                <Layers /> Find stops nearby
              </Link>
            </div>
          </div>
          <RouteMap markers={[{ town: place.town, label: place.name }]} highlight={place.town} className="aspect-[605/520]" />
        </aside>
      </div>
    </div>
  );
}
