"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, LogOut, MessageSquare, Star, Store, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Stars } from "@/components/listing/reviews";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { initials, timeAgo } from "@/lib/format";
import { photos } from "@/lib/photos";
import type { Account } from "@/lib/types";
import { useData } from "@/providers/data-provider";

const SAMPLES = [
  { label: "Sample visitor", email: "visitor@rihla.example", password: "rihla-visitor", icon: UserRound },
  { label: "Sample business", email: "business@rihla.example", password: "rihla-business", icon: Store },
];

const reasons: Record<string, string> = {
  review: "Sign in to write a review. Your trip draft stays saved.",
  message: "Sign in to message this business. Your trip draft stays saved.",
  book: "Sign in to book your trip. Your plan stays exactly as you left it.",
};

export default function AccountPage() {
  return (
    <Suspense>
      <AccountInner />
    </Suspense>
  );
}

function AccountInner() {
  const { account } = useData();
  return account ? <Profile account={account} /> : <AuthForms />;
}

function AuthForms() {
  const params = useSearchParams();
  const router = useRouter();
  const { setAccount, refreshCommunity } = useData();
  const next = params.get("next");
  const reason = reasons[params.get("reason") ?? ""];
  const [tab, setTab] = useState("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>, path: "login" | "register") {
    e.preventDefault();
    await enter(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>, path);
  }

  async function enter(form: Record<string, string>, path: "login" | "register", sample = false) {
    setBusy(true);
    setError(null);
    try {
      const a = await api<Account>(`community/${path}`, { ...form, role: "visitor" });
      setAccount(a);
      await refreshCommunity();
      toast.success(path === "login" ? `Welcome back, ${a.name}` : `Welcome to RIHLA, ${a.name}`);
      router.push(next && next.startsWith("/") ? next : a.role === "business" ? "/business" : "/bookings");
    } catch (err) {
      setError(sample ? "Sample accounts are turned off on this server." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100dvh-72px)] lg:grid-cols-2">
      {/* Fixed-size, sticky photo panel: always the viewport height under the header, never stretched by the form. */}
      <div className="relative hidden lg:block">
        <div className="sticky top-[72px] h-[calc(100dvh-72px)] min-h-[560px] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/photos/forts.jpg"
            alt=""
            className="absolute inset-0 size-full object-cover object-[50%_42%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-garnet/95 via-garnet/35 to-ink/10" />
          <a
            href={photos.forts.url}
            target="_blank"
            rel="noreferrer"
            className="absolute top-4 right-4 rounded-full bg-ink/50 px-2.5 py-1 text-[10px] text-paper/80 backdrop-blur hover:text-paper"
          >
            Photo: {photos.forts.author} · {photos.forts.license}
          </a>
        <div className="absolute inset-x-0 bottom-0 p-12 text-paper xl:p-16">
          <p lang="ar" className="text-2xl text-opal">أهلاً وسهلاً</p>
          <p className="mt-2 max-w-md font-serif text-4xl leading-tight">Book local, follow every pickup, and rate where you went.</p>
        </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md self-center px-4 py-12 sm:py-16">
      <h1 className="text-4xl">Welcome to RIHLA</h1>
      <p className="mt-1.5 text-muted-foreground">
        {reason ?? "Planning works without an account. Sign in to review places and message local businesses."}
      </p>

      <Tabs value={tab} onValueChange={(v) => { setTab(String(v)); setError(null); }} className="mt-8">
        <TabsList className="grid h-10 w-full grid-cols-2">
          <TabsTrigger value="signin">Sign in</TabsTrigger>
          <TabsTrigger value="register">Create account</TabsTrigger>
        </TabsList>

        <TabsContent value="signin">
          <form onSubmit={(e) => submit(e, "login")} className="mt-4 space-y-4 rounded-xl border bg-card p-5">
            <div className="space-y-1.5">
              <Label htmlFor="si-email">Email</Label>
              <Input id="si-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="si-password">Password</Label>
              <Input id="si-password" name="password" type="password" autoComplete="current-password" minLength={8} required />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Sign in
            </Button>
          </form>
        </TabsContent>

        <TabsContent value="register">
          <form onSubmit={(e) => submit(e, "register")} className="mt-4 space-y-4 rounded-xl border bg-card p-5">
            <div className="space-y-1.5">
              <Label htmlFor="r-name">Display name</Label>
              <Input id="r-name" name="name" autoComplete="nickname" maxLength={48} required />
              <p className="text-xs text-muted-foreground">Shown next to your reviews.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-email">Email</Label>
              <Input id="r-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-password">Password</Label>
              <Input id="r-password" name="password" type="password" autoComplete="new-password" minLength={8} required />
              <p className="text-xs text-muted-foreground">At least 8 characters.</p>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Create visitor account
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Running a business?{" "}
              <Link href="/business/register" className="font-medium text-primary hover:underline">
                Register it here
              </Link>
            </p>
          </form>
        </TabsContent>
      </Tabs>

      {/* Demo accounts, seeded by the API (see README). */}
      <div className="mt-6 rounded-xl border border-dashed p-4">
        <p className="text-sm font-medium">Just looking around?</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Sign in to a sample account to see each side of RIHLA.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {SAMPLES.map((s) => (
            <Button key={s.email} variant="outline" disabled={busy} onClick={() => enter({ email: s.email, password: s.password }, "login", true)}>
              <s.icon /> {s.label}
            </Button>
          ))}
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">
        Pilot demo: use fictional details. There is no password recovery yet.
      </p>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Own a business?{" "}
        <Link href="/business/register" className="font-medium text-garnet hover:underline">
          Register it
        </Link>{" "}
        — then sign in here with the same email.
      </p>
      </div>
    </div>
  );
}

function Profile({ account }: { account: Account }) {
  const { community, state, setAccount } = useData();
  const router = useRouter();
  const mine = (community?.reviews ?? []).filter((r) => r.author === account.name);

  const nameOf = (target: string) => {
    const [kind, id] = target.split(":");
    return kind === "place" ? state?.places[id!]?.name : community?.businesses.find((b) => b.id === id)?.name;
  };

  async function signOut() {
    await api("community/logout", {});
    setAccount(null);
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-16 place-items-center rounded-full bg-primary text-xl font-semibold text-primary-foreground">
          {initials(account.name)}
        </span>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold">{account.name}</h1>
          <Badge variant="secondary" className="mt-1">
            {account.role === "business" ? "Business account" : "Visitor account"}
          </Badge>
        </div>
        <div className="flex gap-2">
          <Link href="/messages" className={buttonVariants({ variant: "outline" })}>
            <MessageSquare /> Messages
          </Link>
          <Button variant="ghost" onClick={signOut}>
            <LogOut /> Sign out
          </Button>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Your reviews</h2>
        {mine.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
            You haven&apos;t reviewed anywhere yet. Open a place you visited and select{" "}
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <Star className="size-3.5" /> Write a review
            </span>
            .
          </div>
        ) : (
          <ul className="mt-3 divide-y rounded-xl border bg-card">
            {mine.map((r) => {
              const [kind, id] = r.target.split(":");
              return (
                <li key={r.target} className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={kind === "place" ? `/places/${id}` : `/businesses/${id}`}
                      className="font-medium hover:underline"
                    >
                      {nameOf(r.target) ?? r.target}
                    </Link>
                    <Stars value={r.stars} />
                    <span className="text-xs text-muted-foreground">{timeAgo(r.created)}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{r.comment}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
