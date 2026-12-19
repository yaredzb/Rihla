"use client";

import { useEffect, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";

const words = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** Star rating + comment for a place or business. One review per visitor, editable. */
export function RateDialog({
  target,
  name,
  open,
  onOpenChange,
}: {
  target?: string;
  name: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { account, community, refreshCommunity } = useData();
  const mine = (community?.reviews ?? []).find((r) => r.target === target && r.author === account?.name);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStars(mine?.stars ?? 0);
    setComment(mine?.comment ?? "");
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!stars) return setError("Choose a star rating.");
    if (comment.trim().length < 3) return setError("Write a few words about your visit.");
    setBusy(true);
    try {
      await api("community/reviews", { target, stars, comment });
      await refreshCommunity();
      toast.success(mine ? "Review updated" : "Thanks for rating " + name);
      onOpenChange(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const shown = hover || stars;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-medium">How was {name}?</DialogTitle>
            <DialogDescription>Your rating helps other visitors and the local business. You can edit it later.</DialogDescription>
          </DialogHeader>
          <fieldset className="text-center">
            <legend className="sr-only">Your rating</legend>
            <div className="flex justify-center gap-1" role="radiogroup" aria-label="Star rating" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={stars === n}
                  aria-label={`${n} star${n === 1 ? "" : "s"}`}
                  onClick={() => setStars(n)}
                  onMouseEnter={() => setHover(n)}
                  className="rounded-md p-1 transition-transform hover:scale-110"
                >
                  <Star className={cn("size-9", n <= shown ? "fill-copper text-copper" : "text-muted-foreground/30")} />
                </button>
              ))}
            </div>
            <p className="mt-1 h-5 text-sm font-medium text-copper">{words[shown]}</p>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="rate-comment">Tell others about it</Label>
            <Textarea
              id="rate-comment"
              rows={4}
              maxLength={600}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you enjoy? Anything other visitors should know?"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} {mine ? "Update rating" : "Post rating"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
