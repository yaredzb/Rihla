import type { Recommendation } from "./types";

/**
 * What tends to complete a visit to each kind of place or business.
 * Keys are place kinds (Coast, Desert, Heritage, Farms, Food) or business
 * kinds (Farm, Family, Grocer, Equipment, Crafts, Experience).
 */
const RULES: Record<string, { kinds: string[]; why: string }[]> = {
  Farms: [
    { kinds: ["Family", "Food"], why: "Lunch after the grove" },
    { kinds: ["Heritage"], why: "See the oasis forts nearby" },
    { kinds: ["Crafts"], why: "Pick up a handmade gift" },
  ],
  Heritage: [
    { kinds: ["Food", "Family"], why: "Coffee or a meal close by" },
    { kinds: ["Farms", "Farm"], why: "Walk a date grove next" },
    { kinds: ["Crafts"], why: "Local crafts to take home" },
  ],
  Desert: [
    { kinds: ["Equipment"], why: "Camping gear for the dunes" },
    { kinds: ["Family", "Food"], why: "Dinner before sunset" },
    { kinds: ["Grocer"], why: "Water and supplies on the way" },
  ],
  Coast: [
    { kinds: ["Food", "Family"], why: "Fresh food by the harbour" },
    { kinds: ["Heritage"], why: "Add some history to the day" },
    { kinds: ["Grocer"], why: "Snacks and water for the drive" },
  ],
  Food: [
    { kinds: ["Heritage"], why: "Walk it off at a heritage site" },
    { kinds: ["Farms", "Farm"], why: "Buy produce straight from a farm" },
    { kinds: ["Coast"], why: "A quiet view after eating" },
  ],
  Farm: [
    { kinds: ["Family", "Food"], why: "Somewhere to eat nearby" },
    { kinds: ["Heritage"], why: "A heritage stop on the same road" },
  ],
  Family: [
    { kinds: ["Heritage", "Farms"], why: "Something to see before or after" },
    { kinds: ["Crafts"], why: "Local crafts to take home" },
  ],
  Equipment: [
    { kinds: ["Desert"], why: "Put the gear to use in the dunes" },
    { kinds: ["Grocer"], why: "Food and water for camp" },
  ],
  Grocer: [{ kinds: ["Desert", "Coast"], why: "Where to head with supplies" }],
  Crafts: [{ kinds: ["Heritage", "Food"], why: "Make a morning of it" }],
  Experience: [{ kinds: ["Family", "Food"], why: "Eat locally afterwards" }],
};

export type Complement = { rec: Recommendation; why: string };

/** Pick up to `limit` complementary suggestions, one per rule, nearest first. */
export function complementsFor(kind: string | undefined, recs: Recommendation[], limit = 3): Complement[] {
  const rules = (kind && RULES[kind]) || [];
  const used = new Set<string>();
  const out: Complement[] = [];
  for (const rule of rules) {
    const hit = recs.find((r) => !used.has(r.target) && rule.kinds.includes(r.kind));
    if (hit) {
      used.add(hit.target);
      out.push({ rec: hit, why: rule.why });
    }
    if (out.length >= limit) break;
  }
  // Top up with the nearest paired or closest options.
  for (const r of recs) {
    if (out.length >= limit) break;
    if (used.has(r.target)) continue;
    used.add(r.target);
    out.push({ rec: r, why: r.reason.startsWith("Paired") ? "Recommended by local businesses" : "Close by" });
  }
  return out;
}
