import { cn } from "@/lib/utils";
import { photos } from "@/lib/photos";
import type { PicId } from "@/lib/types";

/**
 * Renders a place or business image.
 * - string id with a licensed photo → photo + visible credit
 * - number ≥ 0 → tile from the illustration sheet (4 × 3 grid)
 * - -1 coast illustration, -2 oasis illustration
 * - otherwise → Arabic name plate
 */
export function PlaceImage({
  pic,
  label,
  ar,
  className,
  credit = true,
}: {
  pic: PicId | undefined;
  label: string;
  ar?: string;
  className?: string;
  credit?: boolean;
}) {
  const base = cn("relative overflow-hidden bg-muted bg-no-repeat", className);

  if (typeof pic === "string" && photos[pic]) {
    const c = photos[pic];
    return (
      <div
        role="img"
        aria-label={label}
        className={cn(base, "bg-cover")}
        style={{ backgroundImage: `url(/img/photos/${pic}.jpg)`, backgroundPosition: c.focus ?? "center" }}
      >
        {credit && (
          <a
            href={c.url}
            target="_blank"
            rel="noreferrer"
            data-no-drag
            onClick={(e) => e.stopPropagation()}
            title={`${c.title}${c.note ? ` (${c.note})` : ""} · ${c.author} · ${c.license}`}
            className="absolute right-1.5 bottom-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[10px] leading-tight text-white/90 backdrop-blur-sm hover:bg-black/75"
          >
            Photo: {c.author} · {c.license}
          </a>
        )}
      </div>
    );
  }

  if (typeof pic === "number" && pic >= 0) {
    return (
      <div
        role="img"
        aria-label={label}
        className={base}
        style={{
          backgroundImage: "url(/img/scenes.png)",
          backgroundSize: "400% 300%",
          backgroundPosition: `${((pic % 4) * 100) / 3}% ${Math.floor(pic / 4) * 50}%`,
        }}
      />
    );
  }

  if (pic === -1 || pic === -2) {
    return (
      <div
        role="img"
        aria-label={label}
        className={cn(base, "bg-cover bg-center")}
        style={{ backgroundImage: `url(/img/${pic === -1 ? "coast" : "oasis"}.png)` }}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={label}
      className={cn(base, "grid place-items-center bg-gradient-to-br from-accent to-secondary")}
    >
      <span lang="ar" dir="rtl" className="px-3 text-center text-2xl font-medium text-accent-foreground/80">
        {ar || label}
      </span>
    </div>
  );
}
