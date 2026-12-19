"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Boxes,
  Check,
  Handshake,
  Inbox,
  LayoutDashboard,
  Loader2,
  MapPin,
  Package,
  Phone,
  Plus,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { LocationPicker } from "@/components/business/location-picker";
import { Stars, useReviews } from "@/components/listing/reviews";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { aed, initials, timeAgo } from "@/lib/format";
import type { Account, Business, Pairing, Thread, Workspace } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";

export default function BusinessPage() {
  const { account, loading } = useData();
  if (loading) return null;
  return account?.role === "business" && account.business ? (
    <Suspense>
      <Dashboard account={account} shop={account.business} />
    </Suspense>
  ) : (
    <Landing />
  );
}

/* ------------------------------------------------------------------ */
/* Landing for businesses that are not signed in                       */
/* ------------------------------------------------------------------ */

function Landing() {
  const benefits = [
    { icon: MapPin, title: "Be on the visitor map", body: "Pin your exact location. Visitors passing nearby see you in Discover." },
    { icon: ShoppingBag, title: "Take pickup orders", body: "Visitors book supplies with their trip. You see each order and mark it ready." },
    { icon: Boxes, title: "Manage stock and prices", body: "Add products, set prices and stock. RIHLA only sends orders you can fill." },
    { icon: Users, title: "Know your customers", body: "See who ordered, how often, and what they said about you." },
  ];
  return (
    <div>
      <section className="relative overflow-hidden bg-ink text-paper">
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url(/img/photos/harbour.jpg)" }} />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6">
          <Badge className="bg-paper/15 text-paper">
            <Store className="size-3" /> For businesses
          </Badge>
          <h1 className="mt-5 max-w-3xl text-5xl leading-[1.05] sm:text-6xl">Be part of the trips visitors plan.</h1>
          <p className="mt-5 max-w-xl text-lg text-paper/75">
            Farms, family kitchens, makers and outfitters across Al Dhafra — get found, take orders and grow with visitors.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/business/register" className={cn(buttonVariants({ size: "lg" }), "rounded-full bg-paper px-6 text-garnet hover:bg-paper/90")}>
              Register your business <ArrowRight />
            </Link>
            <Link href="/account?next=/business" className={cn(buttonVariants({ size: "lg", variant: "ghost" }), "rounded-full px-6 text-paper ring-1 ring-paper/30 hover:bg-paper/10 hover:text-paper")}>
              Business sign in
            </Link>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {benefits.map((b) => (
          <div key={b.title}>
            <span className="grid size-12 place-items-center rounded-2xl bg-garnet/10 text-garnet">
              <b.icon className="size-5" />
            </span>
            <h2 className="mt-4 font-serif text-2xl">{b.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Signed-in dashboard                                                  */
/* ------------------------------------------------------------------ */

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "customers", label: "Customers", icon: Users },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "listing", label: "Listing & location", icon: Store },
  { id: "partners", label: "Partners", icon: Handshake },
  { id: "inbox", label: "Inbox", icon: Inbox },
] as const;
type Tab = (typeof TABS)[number]["id"];

function Dashboard({ account, shop }: { account: Account; shop: string }) {
  const params = useSearchParams();
  const { community, state } = useData();
  const [tab, setTab] = useState<Tab>(params.get("welcome") ? "inventory" : "overview");
  const [work, setWork] = useState<Workspace | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [pairs, setPairs] = useState<Pairing[]>([]);
  const me = community?.businesses.find((b) => b.id === shop);
  const { reviews, average } = useReviews(`business:${shop}`);

  const load = useCallback(async () => {
    const [w, inbox] = await Promise.all([
      api<Workspace>("community/workspace"),
      api<{ threads: Thread[]; pairings: Pairing[] }>("community/inbox"),
    ]);
    setWork(w);
    setThreads(inbox.threads);
    setPairs(inbox.pairings);
  }, []);
  useEffect(() => {
    load().catch((e) => toast.error((e as Error).message));
  }, [load]);

  const open = work?.orders.filter((o) => !["Completed", "Cancelled"].includes(o.status)) ?? [];
  const revenue = work?.orders.filter((o) => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0) ?? 0;
  const lowStock = work ? Object.entries(work.vendor.stock).filter(([, n]) => n < 5) : [];
  const counts: Partial<Record<Tab, number>> = { orders: open.length, inbox: threads.length, partners: pairs.filter((p) => p.target === shop && !p.accepted).length };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-center gap-4">
        <span className="grid size-14 place-items-center rounded-2xl bg-garnet font-serif text-xl text-paper">{initials(me?.name ?? "B")}</span>
        <div className="flex-1">
          <p className="text-xs tracking-[0.2em] text-copper uppercase">Business workspace · {account.name}</p>
          <h1 className="text-3xl sm:text-4xl">{me?.name ?? "Your business"}</h1>
        </div>
        <Link href={`/businesses/${shop}`} className={cn(buttonVariants({ variant: "outline" }), "rounded-full")}>
          View public listing
        </Link>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Workspace" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                tab === t.id && "bg-ink text-paper hover:bg-ink hover:text-paper",
              )}
            >
              <t.icon className="size-4" /> {t.label}
              {!!counts[t.id] && (
                <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-copper px-1.5 text-[11px] text-paper">{counts[t.id]}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {!work ? (
            <Skeleton className="h-96 rounded-2xl" />
          ) : tab === "overview" ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  { icon: ShoppingBag, label: "Open orders", value: String(open.length) },
                  { icon: TrendingUp, label: "Sales via RIHLA", value: aed(revenue) },
                  { icon: Users, label: "Customers", value: String(work.customers.length) },
                  { icon: Star, label: "Rating", value: reviews.length ? `${average.toFixed(1)} (${reviews.length})` : "—" },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border bg-card p-5">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <s.icon className="size-3.5" /> {s.label}
                    </p>
                    <p className="mt-2 font-serif text-3xl">{s.value}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-6 xl:grid-cols-2">
                <Panel title="Needs your attention">
                  <ul className="space-y-2 text-sm">
                    {Object.keys(work.vendor.prices).length === 0 && (
                      <Todo onClick={() => setTab("inventory")} text="Add your first product so visitors can order from you" />
                    )}
                    {open.length > 0 && <Todo onClick={() => setTab("orders")} text={`${open.length} order${open.length === 1 ? "" : "s"} to prepare`} />}
                    {lowStock.map(([k, n]) => (
                      <Todo key={k} onClick={() => setTab("inventory")} text={`${state?.products[k]?.name} is low (${n} left)`} />
                    ))}
                    {!me?.phone && <Todo onClick={() => setTab("listing")} text="Add a phone number to your listing" />}
                    {counts.partners ? <Todo onClick={() => setTab("partners")} text="A business wants to partner with you" /> : null}
                    {Object.keys(work.vendor.prices).length > 0 && !open.length && !lowStock.length && me?.phone && !counts.partners && (
                      <li className="flex items-center gap-2 text-muted-foreground">
                        <Check className="size-4 text-emerald-700" /> All caught up
                      </li>
                    )}
                  </ul>
                </Panel>
                <Panel title="Latest reviews">
                  {reviews.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No reviews yet. Visitors can rate you after collecting an order.</p>
                  ) : (
                    <ul className="space-y-3">
                      {reviews.slice(0, 3).map((r) => (
                        <li key={r.created} className="text-sm">
                          <p className="flex items-center gap-2">
                            <span className="font-medium">{r.author}</span> <Stars value={r.stars} />
                          </p>
                          <p className="mt-0.5 text-muted-foreground">{r.comment}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              </div>
            </div>
          ) : tab === "orders" ? (
            <Orders work={work} reload={load} />
          ) : tab === "customers" ? (
            <Panel title="Customers">
              {work.customers.length === 0 ? (
                <Empty text="Customers appear here after their first booking with you." />
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr className="border-b">
                      <th className="py-2.5 font-medium">Customer</th>
                      <th className="py-2.5 font-medium">Orders</th>
                      <th className="py-2.5 font-medium">Spent</th>
                      <th className="py-2.5 text-right font-medium">Last order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {work.customers.map((c) => (
                      <tr key={c.name + c.last}>
                        <td className="py-3">
                          <span className="flex items-center gap-2.5">
                            <span className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-semibold">{initials(c.name)}</span>
                            {c.name}
                          </span>
                        </td>
                        <td className="py-3">{c.orders}</td>
                        <td className="py-3">{aed(c.spent)}</td>
                        <td className="py-3 text-right text-muted-foreground">{c.last ? timeAgo(c.last) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Panel>
          ) : tab === "inventory" ? (
            <Inventory work={work} reload={load} />
          ) : tab === "listing" ? (
            <ListingForm me={me} />
          ) : tab === "partners" ? (
            <Partners shop={shop} pairs={pairs} reload={load} />
          ) : (
            <Panel title="Inbox">
              {threads.length === 0 ? (
                <Empty text="No enquiries yet. Visitors can message you from your listing." />
              ) : (
                <ul className="divide-y">
                  {threads.map((t) => (
                    <li key={t.id}>
                      <Link href={`/messages?thread=${t.id}`} className="flex justify-between gap-4 py-3 hover:text-garnet">
                        <span className="min-w-0">
                          <span className="font-medium">{t.visitorName}</span>
                          <span className="block truncate text-sm text-muted-foreground">{t.messages.at(-1)?.text}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">{t.messages.length} messages</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card">
      <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <h2 className="font-serif text-xl">{title}</h2>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Todo({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <li>
      <button onClick={onClick} className="flex w-full items-center gap-2 rounded-lg bg-secondary/60 px-3 py-2.5 text-left hover:bg-secondary">
        <span className="size-2 rounded-full bg-copper" /> {text} <ArrowRight className="ml-auto size-4 text-muted-foreground" />
      </button>
    </li>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{text}</p>;
}

const NEXT: Record<string, string> = { Received: "Start preparing", Preparing: "Mark ready", Ready: "Mark collected" };

function Orders({ work, reload }: { work: Workspace; reload: () => Promise<void> }) {
  const { state } = useData();
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [busy, setBusy] = useState<string | null>(null);
  const rows = work.orders.filter((o) => filter === "all" || !["Completed", "Cancelled"].includes(o.status));
  return (
    <Panel
      title="Orders"
      action={
        <div className="flex rounded-full bg-muted p-0.5 text-xs">
          {(["open", "all"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cn("rounded-full px-3 py-1 capitalize", filter === f && "bg-card shadow-sm")}>
              {f}
            </button>
          ))}
        </div>
      }
    >
      {rows.length === 0 ? (
        <Empty text={filter === "open" ? "No open orders. New bookings that include your products appear here." : "No orders yet."} />
      ) : (
        <ul className="divide-y">
          {rows.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-4 py-4">
              <span className="grid size-10 place-items-center rounded-full bg-secondary text-xs font-semibold">{initials(o.customer)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {o.customer} <span className="font-normal text-muted-foreground">· {o.people} travellers</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {o.lines.map((x) => `${x.qty} × ${state?.products[x.item]?.name}`).join(", ")} · {aed(o.total)} · pickup {state?.towns[o.pickup]}
                  {o.created ? ` · ${timeAgo(o.created)}` : ""}
                </p>
              </div>
              <Badge variant={o.status === "Completed" ? "secondary" : o.status === "Cancelled" ? "outline" : "default"}>{o.status}</Badge>
              {NEXT[o.status] && (
                <Button
                  size="sm"
                  className="rounded-full"
                  disabled={busy === o.id}
                  onClick={async () => {
                    setBusy(o.id);
                    try {
                      await api("community/orders/advance", { id: o.id });
                      await reload();
                    } finally {
                      setBusy(null);
                    }
                  }}
                >
                  {busy === o.id && <Loader2 className="animate-spin" />} {NEXT[o.status]}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Inventory({ work, reload }: { work: Workspace; reload: () => Promise<void> }) {
  const { state, refresh } = useData();
  const [adding, setAdding] = useState("");
  const [cap, setCap] = useState(work.vendor.capacity);
  const items = Object.keys(work.vendor.prices);
  const available = Object.entries(state?.products ?? {}).filter(([k]) => !items.includes(k));

  async function save(item: string, price: number, stock: number, remove = false) {
    try {
      await api("community/inventory", { item, price, stock, remove });
      await Promise.all([reload(), refresh()]);
      toast.success(remove ? "Product removed" : "Inventory saved");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Products & stock"
        action={
          available.length > 0 && (
            <div className="flex gap-2">
              <Select value={adding || null} onValueChange={(v) => setAdding(String(v ?? ""))}>
                <SelectTrigger className="h-8 w-48">
                  <SelectValue placeholder="Add a product">
                    {(v: string | null) => available.find(([k]) => k === v)?.[1].name ?? "Add a product"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {available.map(([k, p]) => (
                    <SelectItem key={k} value={k}>
                      {p.name} ({p.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                disabled={!adding}
                onClick={async () => {
                  const ref = state?.products[adding]?.ref ?? 1000;
                  await save(adding, ref, 10);
                  setAdding("");
                }}
              >
                <Plus /> Add
              </Button>
            </div>
          )
        }
      >
        {items.length === 0 ? (
          <Empty text="No products yet. Add what you sell so visitors can pick it up on their trip." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2.5 font-medium">Product</th>
                  <th className="py-2.5 font-medium">Price (AED)</th>
                  <th className="py-2.5 font-medium">In stock</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((k) => (
                  <StockRow
                    key={k}
                    name={state?.products[k]?.name ?? k}
                    unit={state?.products[k]?.unit ?? ""}
                    price={work.vendor.prices[k]!}
                    stock={work.vendor.stock[k] ?? 0}
                    onSave={(p, s) => save(k, p, s)}
                    onRemove={() => save(k, 0, 0, true)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title="Daily capacity">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="cap">Units you can prepare across open orders</Label>
            <Input id="cap" type="number" min={0} max={999} value={cap} onChange={(e) => setCap(Number(e.target.value))} className="w-32" />
          </div>
          <Button
            variant="outline"
            disabled={cap === work.vendor.capacity}
            onClick={async () => {
              await api("community/capacity", { capacity: cap });
              await reload();
              toast.success("Capacity updated");
            }}
          >
            Save
          </Button>
        </div>
      </Panel>
    </div>
  );
}

function StockRow({
  name,
  unit,
  price,
  stock,
  onSave,
  onRemove,
}: {
  name: string;
  unit: string;
  price: number;
  stock: number;
  onSave: (price: number, stock: number) => void;
  onRemove: () => void;
}) {
  const [p, setP] = useState(price / 100);
  const [s, setS] = useState(stock);
  const dirty = s !== stock || Math.round(p * 100) !== price;
  return (
    <tr>
      <td className="py-3">
        <span className="font-medium">{name}</span> <span className="text-muted-foreground">· {unit}</span>
        {stock < 5 && <Badge variant="outline" className="ml-2 border-copper text-copper">Low</Badge>}
      </td>
      <td className="py-3">
        <Input type="number" min={0.5} step={0.5} value={p} onChange={(e) => setP(Number(e.target.value))} className="h-8 w-24" aria-label={`${name} price`} />
      </td>
      <td className="py-3">
        <Input type="number" min={0} max={999} value={s} onChange={(e) => setS(Number(e.target.value))} className="h-8 w-24" aria-label={`${name} stock`} />
      </td>
      <td className="py-3 text-right whitespace-nowrap">
        <Button size="sm" disabled={!dirty} onClick={() => onSave(Math.round(p * 100), s)}>
          Save
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={onRemove} aria-label={`Remove ${name}`}>
          <Trash2 />
        </Button>
      </td>
    </tr>
  );
}

function ListingForm({ me }: { me?: Business }) {
  const { state, refresh } = useData();
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(
    me?.lat != null && me?.lng != null ? { lat: me.lat, lng: me.lng } : null,
  );
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setBusy(true);
        try {
          await api("community/listing", { ...f, town: me?.town ?? 3, lat: loc?.lat ?? null, lng: loc?.lng ?? null });
          await refresh();
          toast.success("Listing saved");
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Panel title="Public listing">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="l-name">Business name</Label>
            <Input id="l-name" name="name" defaultValue={me?.name} required minLength={2} maxLength={60} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="l-phone">
              <Phone className="size-3.5" /> Phone
            </Label>
            <Input id="l-phone" name="phone" type="tel" defaultValue={me?.phone} maxLength={30} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="l-desc">Description</Label>
            <Textarea id="l-desc" name="description" defaultValue={me?.description} rows={4} required minLength={3} maxLength={800} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="l-offer">Visitor offer (optional)</Label>
            <Input id="l-offer" name="offer" defaultValue={me?.offer} maxLength={160} placeholder="e.g. Free tasting with any honey purchase" />
          </div>
        </div>
      </Panel>
      <Panel title="Location">
        <LocationPicker value={loc} onChange={setLoc} />
        {!loc && me && <p className="mt-2 text-xs text-muted-foreground">Currently shown at {state?.towns[me.town]} town centre.</p>}
      </Panel>
      <Button type="submit" size="lg" className="rounded-full px-6" disabled={busy}>
        {busy && <Loader2 className="animate-spin" />} Save listing
      </Button>
    </form>
  );
}

function Partners({ shop, pairs, reload }: { shop: string; pairs: Pairing[]; reload: () => Promise<void> }) {
  const { community, refreshCommunity } = useData();
  const [target, setTarget] = useState("");
  const name = (id: string) => community?.businesses.find((b) => b.id === id)?.name ?? id;
  const options = (community?.businesses ?? []).filter(
    (b) => b.id !== shop && b.canMessage && !pairs.some((p) => p.source === b.id || p.target === b.id),
  );

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Panel title="Invite a partner">
        <p className="text-sm text-muted-foreground">
          When a partner accepts, visitors near either of you see the other first — e.g. a date farm and a family kitchen.
        </p>
        {options.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No other registered businesses to invite yet.</p>
        ) : (
          <div className="mt-4 flex gap-2">
            <Select value={target || null} onValueChange={(v) => setTarget(String(v ?? ""))}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Choose a business">
                  {(v: string | null) => options.find((b) => b.id === v)?.name ?? "Choose a business"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {options.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              disabled={!target}
              onClick={async () => {
                try {
                  await api("community/pairings", { business: target });
                  setTarget("");
                  await reload();
                  toast.success("Invitation sent");
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
            >
              Invite
            </Button>
          </div>
        )}
      </Panel>
      <Panel title="Your partnerships">
        {pairs.length === 0 ? (
          <p className="text-sm text-muted-foreground">None yet.</p>
        ) : (
          <ul className="divide-y">
            {pairs.map((p) => {
              const other = p.source === shop ? p.target : p.source;
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="font-medium">{name(other)}</span>
                  {p.accepted ? (
                    <Badge variant="secondary">
                      <Check className="size-3" /> Active
                    </Badge>
                  ) : p.target === shop ? (
                    <Button
                      size="sm"
                      onClick={async () => {
                        await api("community/pairings/accept", { business: p.id });
                        await Promise.all([reload(), refreshCommunity()]);
                        toast.success("Partnership accepted");
                      }}
                    >
                      Accept
                    </Button>
                  ) : (
                    <Badge variant="outline">Waiting for them</Badge>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
