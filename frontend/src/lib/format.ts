export const aed = (fils: number) =>
  "AED " +
  (fils / 100).toLocaleString("en-US", {
    minimumFractionDigits: fils % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });

export const duration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
};

/** Route clock offsets are minutes after 08:00 on day one. */
export const clock = (offset: number) => {
  const day = Math.floor(offset / 1440);
  const t = 8 * 60 + (offset % 1440);
  const label = `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  return day ? `Day ${day + 1}, ${label}` : label;
};

export const km = (meters: number) => `${Math.round(meters / 1000)} km`;

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export const timeAgo = (seconds: number) => {
  const diff = Date.now() / 1000 - seconds;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return new Date(seconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
