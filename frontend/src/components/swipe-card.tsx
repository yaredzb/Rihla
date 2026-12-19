"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Check, Clock, Navigation, Store, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PlaceImage } from "@/components/place-image";
import { aed, duration } from "@/lib/format";
import type { Business, Place, Recommendation } from "@/lib/types";
import { cn } from "@/lib/utils";

const THRESHOLD = 110;

/**
 * A recommendation card that follows the pointer horizontally. Releasing past
 * the threshold commits Add (right) or Skip (left). Vertical scrolling still
 * works on touch screens thanks to touch-action: pan-y.
 */
export function SwipeCard({
  rec,
  townName,
  productName,
  onDecide,
  leaving,
}: {
  rec: Recommendation;
  townName: string;
  productName?: string;
  onDecide: (dir: "add" | "skip") => void;
  leaving: "add" | "skip" | null;
}) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);

  const place = rec.type === "place" ? (rec as Place & Recommendation) : null;
  const biz = rec.type === "business" ? (rec as Business & Recommendation) : null;

  const offset = leaving ? (leaving === "add" ? 600 : -600) : dx;
  const progress = Math.max(-1, Math.min(1, offset / THRESHOLD));

  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("a,button,[data-no-drag]") || leaving) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!start.current || start.current.id !== e.pointerId) return;
    setDx(e.clientX - start.current.x);
  }
  function end(commit: boolean) {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    if (commit && Math.abs(dx) > THRESHOLD) onDecide(dx > 0 ? "add" : "skip");
    setDx(0);
  }

  return (
    <article
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => end(true)}
      onPointerCancel={() => end(false)}
      onLostPointerCapture={() => end(false)}
      style={{
        transform: `translateX(${offset}px) rotate(${offset / 22}deg)`,
        opacity: leaving ? 0 : 1,
        transition: dragging ? "none" : "transform 320ms cubic-bezier(.2,.8,.2,1), opacity 320ms",
        touchAction: "pan-y",
      }}
      className="relative cursor-grab touch-pan-y overflow-hidden rounded-2xl border bg-card shadow-xl shadow-black/[0.06] select-none active:cursor-grabbing"
      aria-roledescription="suggestion card"
      aria-label={rec.name}
    >
      <div className="relative">
        <PlaceImage
          pic={rec.pic}
          label={rec.name}
          ar={place?.ar}
          className="aspect-[16/10] w-full sm:aspect-[2/1]"
        />
        {/* Live direction feedback */}
        <div
          aria-hidden
          className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground shadow-lg"
          style={{ opacity: Math.max(0, progress), transform: `scale(${0.8 + Math.max(0, progress) * 0.2})` }}
        >
          <Check className="size-4" /> Add
        </div>
        <div
          aria-hidden
          className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1.5 text-sm font-semibold text-background shadow-lg"
          style={{ opacity: Math.max(0, -progress), transform: `scale(${0.8 + Math.max(0, -progress) * 0.2})` }}
        >
          <X className="size-4" /> Skip
        </div>
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 transition-colors",
            progress > 0.3 && "bg-primary/10",
            progress < -0.3 && "bg-foreground/10",
          )}
        />
      </div>

      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant={biz ? "default" : "secondary"} className="gap-1">
            {biz ? <Store className="size-3" /> : null}
            {biz ? `Local business · ${biz.kind}` : place?.kind}
          </Badge>
          <span className="flex items-center gap-1 text-muted-foreground">
            <Navigation className="size-3" /> {rec.reason}
          </span>
        </div>
        <div>
          <h2 className="text-xl font-semibold">{rec.name}</h2>
          <p className="text-sm text-muted-foreground">
            {townName} ·{" "}
            <Link
              href={place ? `/places/${rec.id}` : `/businesses/${rec.id}`}
              className="font-medium text-primary hover:underline underline-offset-4"
            >
              View details
            </Link>
          </p>
        </div>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {place?.description || biz?.description || biz?.offer || (biz && productName ? `Sells ${productName}. Pick up on your route.` : "")}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {place && (
            <>
              <span className="flex items-center gap-1 text-muted-foreground">
                <Clock className="size-3.5" /> {duration(place.minutes)} visit
              </span>
              <span className="font-medium">{place.price ? aed(place.price) : "Free entry"}</span>
            </>
          )}
          {biz && productName && biz.price != null && (
            <span className="font-medium">
              {productName} · {aed(biz.price)}
            </span>
          )}
          {biz?.offer && <Badge variant="outline" className="border-sand bg-accent text-accent-foreground">Offer: {biz.offer}</Badge>}
        </div>
      </div>
    </article>
  );
}
