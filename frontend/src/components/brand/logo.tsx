import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * RIHLA mark: a pointed fort arch (the gateway of a Liwa fort) framing the
 * dunes, with a four-point navigation star — the journey from one place out
 * into the region.
 */
export function LogoMark({ className, tone = "brand" }: { className?: string; tone?: "brand" | "light" }) {
  const arch = tone === "light" ? "#f3f3ef" : "#471d30";
  const dune = tone === "light" ? "#c4dadd" : "#c4dadd";
  const star = tone === "light" ? "#471d30" : "#e7c9a9";
  return (
    <svg viewBox="0 0 40 44" className={cn("h-9 w-auto", className)} aria-hidden>
      <path d="M4 42V19.5C4 10.8 11 4.6 20 1.5 29 4.6 36 10.8 36 19.5V42Z" fill={arch} />
      <path d="M8.5 42V20.5C8.5 13.6 13.6 8.6 20 6.1 26.4 8.6 31.5 13.6 31.5 20.5V42Z" fill="none" stroke={dune} strokeOpacity=".35" strokeWidth="1" />
      <path d="M4 34.5C10 30.5 15.5 30 21 32.3 26.5 34.6 31 33.6 36 30.4V42H4Z" fill={dune} />
      <path d="M4 38.6C11.5 35.8 18 36.2 24 38.2 28.4 39.7 32.4 39.4 36 37.8V42H4Z" fill="#94523f" />
      <path d="M20 12.2 21.3 17.2 26.3 18.5 21.3 19.8 20 24.8 18.7 19.8 13.7 18.5 18.7 17.2Z" fill={star} />
    </svg>
  );
}

export function Logo({ tone = "brand", href = "/", className }: { tone?: "brand" | "light"; href?: string; className?: string }) {
  return (
    <Link
      href={href}
      aria-label="RIHLA home"
      className={cn("flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
    >
      <LogoMark tone={tone} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif text-[22px] font-semibold tracking-[0.18em]",
            tone === "light" ? "text-paper" : "text-garnet",
          )}
        >
          RIHLA
        </span>
        <span
          className={cn(
            "mt-1 flex items-center gap-1.5 text-[10.5px] tracking-[0.2em] uppercase",
            tone === "light" ? "text-paper/70" : "text-muted-foreground",
          )}
        >
          Al Dhafra <span lang="ar" className="text-[13px] tracking-normal normal-case">رحلة</span>
        </span>
      </span>
    </Link>
  );
}
