import type { AppState, Community } from "./types";

export type FeedItem = {
  id: string;
  kind: "event" | "offer" | "partner";
  title: string;
  body: string;
  when: string; // short label: "On now", "In 12 days", "Offer"
  live: boolean;
  sort: number; // lower first
  href: string;
  town?: number; // where it happens, for "near my trip" ranking
};

const DAY = 86400000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Upcoming regional events, current offers and new partnerships. */
export function buildFeed(state: AppState | null, community: Community | null): FeedItem[] {
  if (!state) return [];
  const today = new Date(state.today + "T00:00:00");
  const month = today.getMonth() + 1;
  const items: FeedItem[] = [];

  for (const e of state.events) {
    let live = e.months.includes(month);
    let days: number;
    if (e.start && e.end) {
      const s = new Date(e.start + "T00:00:00").getTime();
      const end = new Date(e.end + "T00:00:00").getTime();
      live = today.getTime() >= s && today.getTime() <= end;
      days = Math.round((s - today.getTime()) / DAY);
      if (today.getTime() > end) continue;
    } else {
      // Next month in the event's season
      const ahead = e.months.map((m) => (m - month + 12) % 12).sort((a, b) => a - b)[0] ?? 0;
      const start = new Date(today.getFullYear(), today.getMonth() + ahead, 1);
      days = live ? 0 : Math.round((start.getTime() - today.getTime()) / DAY);
    }
    const place = state.places[e.place];
    items.push({
      id: `event:${e.id}`,
      kind: "event",
      title: e.name,
      body: `${e.detail}${place ? ` Near ${place.name}.` : ""}`,
      when: live ? "On now" : days <= 31 ? `In ${days} days` : `From ${MONTHS[(month - 1 + Math.round(days / 30)) % 12]}`,
      live,
      sort: live ? -1 : days,
      href: place ? `/places/${place.id}` : "/discover",
      town: place?.town,
    });
  }

  for (const b of community?.businesses ?? []) {
    if (!b.offer) continue;
    items.push({
      id: `offer:${b.id}:${b.offer}`,
      kind: "offer",
      title: `Offer at ${b.name}`,
      body: b.offer,
      when: "Offer",
      live: true,
      sort: 5,
      href: `/businesses/${b.id}`,
      town: b.town,
    });
  }

  for (const p of community?.pairings ?? []) {
    const a = community?.businesses.find((b) => b.id === p.source);
    const b = community?.businesses.find((x) => x.id === p.target);
    if (!a || !b) continue;
    items.push({
      id: `pair:${p.id}`,
      kind: "partner",
      title: `${a.name} × ${b.name}`,
      body: "These local businesses now recommend each other. Visit both on one trip.",
      when: "New",
      live: false,
      sort: 10,
      href: `/businesses/${a.id}`,
      town: a.town,
    });
  }

  return items.sort((x, y) => x.sort - y.sort);
}
