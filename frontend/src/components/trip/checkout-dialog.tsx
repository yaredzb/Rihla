"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Timer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import { aed } from "@/lib/format";
import type { Plan, Trip } from "@/lib/types";
import { useData } from "@/providers/data-provider";

type Hold = { id: string; plan: Plan; expires: number };

/**
 * Two-step demo checkout: reserve stock for 10 minutes, then confirm.
 * No payment is taken.
 */
export function CheckoutDialog({
  open,
  onOpenChange,
  trip,
  plan,
  onReplan,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  trip: Trip;
  plan: Plan;
  onReplan: () => void;
}) {
  const { refresh } = useData();
  const router = useRouter();
  const [hold, setHold] = useState<Hold | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!hold) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [hold]);

  useEffect(() => {
    if (!open) return;
    setDone(false);
    setError(null);
    setHold(null);
    setBusy(true);
    api<Hold>("hold", { trip, accepted: plan })
      .then(setHold)
      .catch((e) => setError((e as Error).message))
      .finally(() => setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const left = hold ? Math.max(0, Math.ceil(hold.expires - now / 1000)) : 0;

  async function finish(confirm: boolean) {
    if (!hold) return onOpenChange(false);
    setBusy(true);
    try {
      await api("finish", { id: hold.id, confirm });
      if (confirm) {
        setDone(true);
        toast.success("Trip confirmed", { description: "Suppliers can now see your order in their workspace." });
        refresh();
      } else {
        onOpenChange(false);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o && hold && !done ? finish(false) : onOpenChange(o))}>
      <DialogContent className="sm:max-w-md">
        {done ? (
          <>
            <DialogHeader>
              <CheckCircle2 className="size-10 text-primary" />
              <DialogTitle className="font-serif text-2xl font-medium">Your trip is booked</DialogTitle>
              <DialogDescription>
                Suppliers have your pickup requests. Follow each one as it&apos;s prepared, and rate your visit afterwards.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  onOpenChange(false);
                  router.push("/bookings");
                }}
              >
                Track my booking
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl font-medium">Confirm your booking</DialogTitle>
              <DialogDescription>
                We&apos;re holding the stock for 10 minutes while you confirm. You pay each supplier at pickup.
              </DialogDescription>
            </DialogHeader>

            {busy && !hold && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Checking current stock and prices…
              </p>
            )}

            {error && (
              <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <p>{error}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onReplan();
                  }}
                >
                  Recalculate plan
                </Button>
              </div>
            )}

            {hold && (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm">
                  <span className="flex items-center gap-2">
                    <Timer className="size-4" /> Held for
                  </span>
                  <span className="font-medium tabular-nums">
                    {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
                  </span>
                </div>
                <Progress value={(left / 600) * 100} />
                <div className="flex justify-between text-sm">
                  <span>Total to pay at pickup</span>
                  <span className="font-semibold">{aed(hold.plan.total)}</span>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => finish(false)} disabled={busy}>
                Cancel
              </Button>
              <Button onClick={() => finish(true)} disabled={!hold || busy || left === 0}>
                {busy && hold ? <Loader2 className="animate-spin" /> : null} Confirm booking
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
