"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlaceImage } from "@/components/place-image";
import { aed, duration } from "@/lib/format";
import type { Place } from "@/lib/types";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";

export function AddStopButton({ place, size = "sm" }: { place: Place; size?: "sm" | "default" | "lg" }) {
  const { hasStop, addStop, removeStop } = useTrip();
  const router = useRouter();
  const added = hasStop(place.id);
  return (
    <Button
      size={size}
      variant={added ? "secondary" : "default"}
      aria-pressed={added}
      onClick={() => {
        if (added) {
          removeStop(place.id);
          toast(`Removed ${place.name} from your trip`);
        } else {
          addStop(place.id);
          toast.success(`Added ${place.name}`, {
            description: "Find nearby stops in Discover, or open My trip to plan the route.",
            action: { label: "Discover", onClick: () => router.push("/discover") },
          });
        }
      }}
    >
      {added ? <Check /> : <Plus />}
      {added ? "In your trip" : "Add to trip"}
    </Button>
  );
}

export function PlaceCard({ place }: { place: Place }) {
  const { town } = useData();
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-lg hover:shadow-black/5">
      <div className="relative overflow-hidden">
        <Link href={`/places/${place.id}`} aria-label={`Open ${place.name}`} tabIndex={-1} className="absolute inset-0" />
        <PlaceImage
          pic={place.pic}
          label={place.name}
          ar={place.ar}
          className="pointer-events-none aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.02] [&>a]:pointer-events-auto"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary" className="font-medium">
            {place.kind}
          </Badge>
          <span>{town(place.town)}</span>
        </div>
        <div>
          <h3 className="text-base font-semibold leading-snug">
            <Link href={`/places/${place.id}`} className="hover:underline underline-offset-4">
              {place.name}
            </Link>
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{place.description}</p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" />
              {duration(place.minutes)}
            </span>
            <span className="font-medium text-foreground">{place.price ? aed(place.price) : "Free"}</span>
          </div>
          <AddStopButton place={place} />
        </div>
      </div>
    </article>
  );
}
