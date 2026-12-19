"use client";

import { use, useState } from "react";
import Link from "next/link";
import { notFound, usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Check, Layers, Loader2, MapPin, MessageSquare, Package, Phone, Tag } from "lucide-react";
import { toast } from "sonner";
import { RateButton, RatingSummary, ReviewSection } from "@/components/listing/reviews";
import { PairsWell } from "@/components/pairs-well";
import { PlaceImage } from "@/components/place-image";
import { RouteMap } from "@/components/route-map";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { aed } from "@/lib/format";
import type { Thread } from "@/lib/types";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

export default function BusinessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { state, community, loading, town, account } = useData();
  const { trip, update } = useTrip();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading || !state || !community) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
        <Skeleton className="aspect-[21/9] w-full rounded-2xl" />
      </div>
    );
  }
  const biz = community.businesses.find((b) => b.id === id);
  if (!biz) notFound();

  const product = biz.item ? state.products[biz.item] : undefined;
  const picked = trip.lines.some((l) => l.vendor === id);
  const pairs = community.pairings
    .filter((p) => p.source === id || p.target === id)
    .map((p) => community.businesses.find((b) => b.id === (p.source === id ? p.target : p.source)))
    .filter(Boolean);

  function addPickup() {
    if (!biz?.item) return;
    update((t) => {
      const existing = t.lines.find((l) => l.item === biz.item);
      return {
        lines: existing
          ? t.lines.map((l) => (l.item === biz.item ? { ...l, vendor: id, receipt: null } : l))
          : [...t.lines, { item: biz.item!, qty: 1, vendor: id }],
      };
    });
    toast.success(`Pickup from ${biz.name} added to your trip`);
  }

  function startMessage() {
    if (!account) return router.push(`/account?next=${encodeURIComponent(pathname)}&reason=message`);
    setOpen(true);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const thread = await api<Thread>("community/messages", { business: id, text, stop: trip.stops[0] ?? "" });
      toast.success("Message sent");
      router.push(`/messages?thread=${thread.id}`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <Link href="/discover" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Discover
      </Link>

      <div className="mt-4 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-10">
          <PlaceImage pic={biz.pic} label={biz.name} className="aspect-[16/9] w-full rounded-2xl" />
          <header>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge>Local business · {biz.kind}</Badge>
              <span className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="size-3.5" /> {town(biz.town)}
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{biz.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <RatingSummary target={`business:${id}`} />
              <RateButton target={`business:${id}`} name={biz.name} size="sm" />
            </div>
            {biz.phone && (
              <a href={`tel:${biz.phone.replace(/\s/g, "")}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-garnet hover:underline">
                <Phone className="size-4" /> {biz.phone}
              </a>
            )}
            {biz.description && <p className="mt-5 max-w-2xl text-[17px] leading-relaxed">{biz.description}</p>}
          </header>

          <div className="grid gap-3 sm:grid-cols-2">
            {product && (
              <div className="rounded-xl border bg-card p-4">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Package className="size-3.5" /> Available for pickup
                </p>
                <p className="mt-1 font-medium">{product.name}</p>
                <p className="text-sm text-muted-foreground">
                  {biz.price != null ? aed(biz.price) : ""} per {product.unit}
                </p>
              </div>
            )}
            {biz.offer && (
              <div className="rounded-xl border border-amber-300/60 bg-accent/60 p-4">
                <p className="flex items-center gap-1.5 text-xs text-accent-foreground">
                  <Tag className="size-3.5" /> Current offer
                </p>
                <p className="mt-1 font-medium">{biz.offer}</p>
              </div>
            )}
          </div>

          {pairs.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold">Recommended by {biz.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">Businesses that agreed to recommend each other.</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {pairs.map((p) => (
                  <li key={p!.id}>
                    <Link href={`/businesses/${p!.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      {p!.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <PairsWell target={`business:${id}`} kind={biz.kind} name={biz.name} />

          <Separator />
          <ReviewSection target={`business:${id}`} name={biz.name} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-2 rounded-xl border bg-card p-5">
            {product && (
              <Button size="lg" className="w-full" variant={picked ? "secondary" : "default"} onClick={addPickup} disabled={picked}>
                {picked ? <Check /> : <Package />} {picked ? "Pickup in your trip" : `Pick up ${product.name.toLowerCase()}`}
              </Button>
            )}
            {biz.canMessage ? (
              <Button size="lg" variant="outline" className="w-full" onClick={startMessage}>
                <MessageSquare /> Message {biz.name}
              </Button>
            ) : (
              <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                This listing hasn&apos;t been claimed yet, so messaging is unavailable.
              </p>
            )}
            <Link href={`/discover?from=${id}`} className={buttonVariants({ variant: "ghost", size: "lg", className: "w-full" })}>
              <Layers /> What&apos;s nearby
            </Link>
          </div>
          <RouteMap markers={[{ town: biz.town, label: biz.name }]} highlight={biz.town} className="aspect-[605/520]" />
        </aside>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={sendMessage} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Message {biz.name}</DialogTitle>
              <DialogDescription>
                Ask about opening times, stock or arranging a pickup. They&apos;ll reply in your Messages.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              rows={5}
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Hello, we're visiting ${town(biz.town)}…`}
              aria-label="Message"
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !text.trim()}>
                {busy && <Loader2 className="animate-spin" />} Send message
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
