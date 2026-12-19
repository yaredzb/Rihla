"use client";

import { useId, useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Prompt box used on the home hero and in the assistant workspace. */
export function AskComposer({
  onSubmit,
  pending = false,
  placeholder = "Describe the day you want, e.g. “A Liwa day for five with dates and lunch under AED 800”",
  value,
  onChange,
  className,
  autoFocus,
  tone = "default",
}: {
  onSubmit: (text: string) => void;
  pending?: boolean;
  placeholder?: string;
  value?: string;
  onChange?: (v: string) => void;
  className?: string;
  autoFocus?: boolean;
  tone?: "default" | "hero";
}) {
  const id = useId();
  const [local, setLocal] = useState("");
  const text = value ?? local;
  const setText = onChange ?? setLocal;

  function submit() {
    if (!text.trim() || pending) return;
    onSubmit(text.trim());
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className={cn(
        "flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-sm transition-shadow focus-within:ring-3 focus-within:ring-ring/30",
        tone === "hero" && "border-white/20 shadow-2xl shadow-black/30",
        className,
      )}
    >
      <label htmlFor={id} className="sr-only">
        Ask RIHLA to plan your trip
      </label>
      <textarea
        id={id}
        rows={2}
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        maxLength={2400}
        placeholder={placeholder}
        className="min-h-20 flex-1 resize-none sm:min-h-12 bg-transparent px-2 py-2 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground"
      />
      <Button type="submit" size="icon-lg" disabled={!text.trim() || pending} aria-label="Send to RIHLA" className="rounded-xl">
        {pending ? <Loader2 className="animate-spin" /> : <ArrowUp />}
      </Button>
    </form>
  );
}
