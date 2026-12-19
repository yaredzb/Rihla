"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RateDialog } from "./rate-dialog";
import { initials, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";

export function Stars({ value, size = "sm" }: { value: number; size?: "sm" | "lg" }) {
  return (
    <span className="inline-flex" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={cn(
            size === "lg" ? "size-5" : "size-3.5",
            n <= Math.round(value) ? "fill-copper text-copper" : "fill-muted text-muted-foreground/30",
          )}
        />
      ))}
    </span>
  );
}

export function useReviews(target: string) {
  const { community } = useData();
  const reviews = (community?.reviews ?? []).filter((r) => r.target === target);
  const average = reviews.length ? reviews.reduce((s, r) => s + r.stars, 0) / reviews.length : 0;
  return { reviews, average };
}

export function RatingSummary({ target }: { target: string }) {
  const { reviews, average } = useReviews(target);
  if (!reviews.length) return <span className="text-sm text-muted-foreground">No reviews yet</span>;
  return (
    <span className="flex items-center gap-2 text-sm">
      <Stars value={average} />
      <span className="font-medium">{average.toFixed(1)}</span>
      <span className="text-muted-foreground">
        ({reviews.length} review{reviews.length === 1 ? "" : "s"})
      </span>
    </span>
  );
}

/** Rate button that works for every visitor state: signed out → sign in, business account → explain, visitor → dialog. */
export function RateButton({
  target,
  name,
  size = "default",
  className,
}: {
  target: string;
  name: string;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const { account } = useData();
  const { reviews } = useReviews(target);
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const mine = account ? reviews.find((r) => r.author === account.name) : undefined;
  const noun = target.startsWith("business:") ? "business" : "place";

  if (account?.role === "business") {
    return (
      <p className={cn("text-xs text-muted-foreground", className)}>
        Ratings come from visitors. Sign in with a visitor account to rate this {noun}.
      </p>
    );
  }
  return (
    <>
      <Button
        size={size}
        className={cn("rounded-full", className)}
        onClick={() =>
          account ? setOpen(true) : router.push(`/account?next=${encodeURIComponent(pathname)}&reason=review`)
        }
      >
        <Star className={mine ? "fill-current" : ""} /> {mine ? `Edit your ${mine.stars}★ rating` : `Rate ${name}`}
      </Button>
      <RateDialog target={target} name={name} open={open} onOpenChange={setOpen} />
    </>
  );
}

export function ReviewSection({ target, name }: { target: string; name: string }) {
  const { reviews, average } = useReviews(target);
  // Distribution of stars, 5 → 1
  const counts = [5, 4, 3, 2, 1].map((n) => reviews.filter((r) => r.stars === n).length);

  return (
    <section aria-labelledby="reviews" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="reviews" className="text-3xl">
          Ratings & reviews
        </h2>
        <RateButton target={target} name={name} />
      </div>

      {reviews.length > 0 ? (
        <div className="grid gap-6 rounded-2xl border bg-card p-6 sm:grid-cols-[180px_1fr]">
          <div className="text-center sm:border-r sm:pr-6">
            <p className="font-serif text-6xl">{average.toFixed(1)}</p>
            <Stars value={average} size="lg" />
            <p className="mt-1 text-sm text-muted-foreground">
              {reviews.length} {reviews.length === 1 ? "rating" : "ratings"}
            </p>
          </div>
          <ul className="space-y-1.5 self-center">
            {counts.map((c, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <span className="w-3 text-muted-foreground">{5 - i}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-copper" style={{ width: `${(c / reviews.length) * 100}%` }} />
                </span>
                <span className="w-5 text-right text-muted-foreground">{c}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
          No ratings yet. Been there? Be the first to rate {name}.
        </p>
      )}

      {reviews.length > 0 && (
        <ul className="divide-y rounded-2xl border bg-card">
          {reviews.map((r) => (
            <li key={`${r.author}-${r.created}`} className="flex gap-3 p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-garnet text-xs font-semibold text-paper">
                {initials(r.author)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium">{r.author}</span>
                  <Stars value={r.stars} />
                  <span className="text-xs text-muted-foreground">{timeAgo(r.created)}</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Ratings are self-reported by visitors in this pilot and are not proof of a visit or purchase.
      </p>
    </section>
  );
}
