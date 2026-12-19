import type { Trip } from "./types";

export const emptyTrip: Trip = {
  origin: 0,
  end: 3,
  days: 1,
  people: 2,
  lines: [],
  stops: [],
  budget: 0,
  caps: {},
  weights: [40, 30, 30],
  accessible: false,
  split: false,
  delivery: false,
  localOnly: false,
};

export const sampleTrip: Trip = {
  ...emptyTrip,
  days: 3,
  people: 5,
  stops: ["farm", "fort"],
  budget: 150000,
  lines: [
    { item: "dates", qty: 2 },
    { item: "tent", qty: 1 },
    { item: "water", qty: 3 },
    { item: "meal", qty: 5 },
  ],
};

export const priorities = [
  {
    id: "balanced",
    label: "Balanced",
    hint: "A fair mix of price, time and local impact",
    weights: [40, 30, 30],
  },
  { id: "value", label: "Lowest cost", hint: "Cheapest combination of suppliers", weights: [100, 0, 0] },
  { id: "convenience", label: "Least driving", hint: "Fewest minutes on the road", weights: [0, 100, 0] },
  {
    id: "community",
    label: "Support local",
    hint: "Spend more with independent families and farms",
    weights: [0, 0, 100],
  },
] as const;

export const priorityOf = (weights: number[]) =>
  priorities.find((p) => p.weights.every((w, i) => w === weights[i]))?.id ?? "balanced";

export const assistantExamples = [
  "Plan a Liwa day with the Date palm grove and Liwa heritage walk for five people under AED 800.",
  "Suggest a quiet coastal stop and somewhere local to eat.",
  "Add 2 kg of Khalas dates and drinking water for 4 people.",
  "Set a reminder called Liwa pickup for 2027-03-05 at 12:30 Dubai time.",
];
