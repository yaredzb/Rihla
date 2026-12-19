// Shapes returned by the RIHLA FastAPI backend (api/main.py, api/community.py,
// api/agent.py). Prices are always integer fils (1 AED = 100 fils).

export type PicId = number | string | null;

export type Place = {
  id: string;
  name: string;
  town: number;
  pic: PicId;
  kind: string;
  subtitle: string;
  description: string;
  price: number;
  minutes: number;
  accessible: boolean;
  ar: string;
  region: string;
  best: string;
  tip: string;
};

export type Product = {
  name: string;
  unit: string;
  category: string;
  pic: PicId;
  ref: number | null;
  aliases: string;
  ar: string;
};

export type RegionalEvent = {
  id: string;
  name: string;
  ar: string;
  place: string;
  months: number[];
  when: string;
  detail: string;
  start?: string;
  end?: string;
  confirmed: boolean;
};

export type Vendor = {
  id: string;
  name: string;
  town: number;
  kind: string;
  capacity: number;
  prices: Record<string, number>;
  stock: Record<string, number>;
};

export type AppState = {
  towns: string[];
  places: Record<string, Place>;
  products: Record<string, Product>;
  events: RegionalEvent[];
  categories: string[];
  coords: [number, number][];
  online: boolean;
  ai: string | null;
  today: string;
  vendors: Vendor[];
  orders: Order[];
};

export type Line = { item: string; qty: number; vendor?: string; receipt?: number | null };

export type Trip = {
  origin: number;
  end: number;
  days: number;
  people: number;
  lines: Line[];
  stops: string[];
  budget: number;
  caps: Record<string, number>;
  weights: number[];
  accessible: boolean;
  split: boolean;
  delivery: boolean;
  localOnly: boolean;
};

export type PlanItem = {
  item: string;
  qty: number;
  vendor: string;
  town: number;
  pickup: number;
  local: boolean;
  kind: string;
  price: number;
  name: string;
};

export type Route = { nodes: number[]; meters: number; minutes: number; times: number[] };

export type Plan = {
  optimal?: boolean;
  error?: string;
  items: PlanItem[];
  route: Route;
  hub: number | null;
  direct: boolean;
  total: number;
  service: number;
  spend: Record<string, number>;
  local: number;
  singleTotal?: number;
  splitTotal?: number;
  other?: Plan;
  baseline?: Route;
  short?: string[];
  alternatives?: unknown;
};

export type Order = {
  id: string;
  status: Record<string, string>;
  plan: Plan;
  [k: string]: unknown;
};

export type Account = {
  id: string;
  name: string;
  role: "visitor" | "business";
  business: string | null;
};

export type Business = {
  id: string;
  name: string;
  town: number;
  kind: string;
  pic: PicId;
  offer?: string;
  description?: string;
  item: string | null;
  price?: number | null;
  canMessage: boolean;
  phone?: string;
  lat?: number | null;
  lng?: number | null;
};

export type Review = {
  target: string;
  stars: number;
  comment: string;
  author: string;
  created: number;
};

export type Pairing = { id: string; source: string; target: string; accepted: boolean };

export type Community = {
  businesses: Business[];
  reviews: Review[];
  pairings: Pairing[];
  account: Account | null;
};

export type Recommendation = (Place | Business) & {
  target: string;
  type: "place" | "business";
  reason: string;
  minutesAway: number;
};

export type ThreadMessage = { author: string; role: string; text: string; created: number };

export type Thread = {
  id: string;
  visitor: string;
  visitorName: string;
  business: string;
  stop: string | null;
  messages: ThreadMessage[];
};

export type AssistantSummary = {
  total_aed: number;
  local_aed: number;
  minutes: number;
  towns: string[];
  stops: string[];
  basket: string[];
};

export type AssistantReply = {
  reply: string;
  model: string;
  tools: { name: string; ok: boolean }[];
  proposal: Partial<Trip> | null;
  summary: AssistantSummary | null;
  reminder: { title: string; local: string; utc: string } | null;
  suggestions: { id: string; type: "place" | "business"; name: string; reason: string; town: string }[];
};

export type BookingStatus = "Received" | "Preparing" | "Ready" | "Completed" | "Booked" | "Cancelled";

export type Booking = {
  id: string;
  status: Record<string, BookingStatus>;
  plan: Plan;
  trip: Trip;
  created: number;
  customer?: string;
  cancelled?: boolean;
};

export type WorkspaceOrder = {
  id: string;
  status: BookingStatus;
  lines: PlanItem[];
  total: number;
  customer: string;
  created: number;
  people: number;
  pickup: number;
};

export type Workspace = {
  vendor: Vendor;
  orders: WorkspaceOrder[];
  customers: { name: string; orders: number; spent: number; last: number }[];
};
