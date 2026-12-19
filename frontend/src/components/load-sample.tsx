"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { sampleTrip } from "@/lib/trip";
import { useTrip } from "@/providers/trip-provider";

export function LoadSampleButton({
  children = "Use this sample trip",
  variant = "default",
}: {
  children?: React.ReactNode;
  variant?: "default" | "outline" | "secondary";
}) {
  const { trip, replace } = useTrip();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const hasDraft = trip.stops.length > 0 || trip.lines.length > 0;

  function load() {
    replace(sampleTrip);
    setOpen(false);
    toast.success("Sample Liwa trip loaded", { description: "Review it, then select Plan my route." });
    router.push("/trip");
  }

  return (
    <>
      <Button variant={variant} onClick={() => (hasDraft ? setOpen(true) : load())}>
        {children}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace your current trip?</DialogTitle>
            <DialogDescription>
              You already have {trip.stops.length} stop{trip.stops.length === 1 ? "" : "s"} and{" "}
              {trip.lines.length} supply item{trip.lines.length === 1 ? "" : "s"} in your trip. Loading the sample
              will replace them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep my trip</DialogClose>
            <Button onClick={load}>Replace with sample</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
