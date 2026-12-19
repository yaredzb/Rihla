"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, Store } from "lucide-react";
import { toast } from "sonner";
import { LocationPicker } from "@/components/business/location-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import type { Account } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";

const KINDS = [
  { id: "Farm", label: "Farm or grove", hint: "Dates, vegetables, honey" },
  { id: "Family", label: "Family kitchen", hint: "Home-cooked meals" },
  { id: "Grocer", label: "Grocer or shop", hint: "Water, bread, supplies" },
  { id: "Equipment", label: "Outfitter", hint: "Tents, camping gear" },
  { id: "Crafts", label: "Crafts maker", hint: "Sadu, weaving, gifts" },
  { id: "Experience", label: "Experience host", hint: "Tours, camps, visits" },
];

const STEPS = ["Your business", "Location & contact", "Your account"];

export default function RegisterBusinessPage() {
  const router = useRouter();
  const { account, community, setAccount, refresh } = useData();
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"new" | "claim">("new");
  const [claim, setClaim] = useState("");
  const [f, setF] = useState({
    business_name: "",
    kind: "Farm",
    description: "",
    phone: "",
    name: "",
    email: "",
    password: "",
    invite: "",
  });
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const unclaimed = (community?.businesses ?? []).filter((b) => !b.canMessage);

  function validate(i: number) {
    if (i === 0) {
      if (mode === "claim") return claim ? null : "Choose the listing you run.";
      if (f.business_name.trim().length < 2) return "Enter your business name.";
      if (f.description.trim().length < 10) return "Describe your business in a sentence or two.";
    }
    if (i === 1) {
      if (mode === "new" && !loc) return "Pick your location on the map.";
      if (f.phone.replace(/\D/g, "").length < 7) return "Enter a phone number visitors and RIHLA can reach.";
    }
    if (i === 2) {
      if (!f.name.trim()) return "Enter your name.";
      if (!/^\S+@\S+\.\S+$/.test(f.email)) return "Enter a valid email.";
      if (f.password.length < 8) return "Use at least 8 characters for your password.";
    }
    return null;
  }

  function next() {
    const err = validate(step);
    setError(err);
    if (!err) setStep(step + 1);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate(2);
    if (err) return setError(err);
    setBusy(true);
    setError(null);
    try {
      const a = await api<Account>("community/register", {
        ...f,
        role: "business",
        claim: mode === "claim" ? claim : "",
        lat: loc?.lat ?? null,
        lng: loc?.lng ?? null,
      });
      setAccount(a);
      await refresh();
      toast.success("Welcome to RIHLA", { description: "Add your products and stock to start receiving orders." });
      router.push("/business?welcome=1");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (account) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-3xl">You&apos;re already signed in</h1>
        <p className="mt-3 text-muted-foreground">
          {account.role === "business"
            ? "Your business workspace is ready."
            : "Business accounts are separate from visitor accounts. Sign out first to register a business."}
        </p>
        <Link href={account.role === "business" ? "/business" : "/account"} className="mt-6 inline-block font-medium text-garnet hover:underline">
          {account.role === "business" ? "Open workspace →" : "Manage account →"}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link href="/business" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> For businesses
      </Link>
      <h1 className="mt-4 text-4xl sm:text-5xl">Register your business</h1>
      <p className="mt-2 text-muted-foreground">Takes about two minutes. You can edit everything later.</p>

      {/* Stepper */}
      <ol className="mt-8 grid grid-cols-3 gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-col gap-2">
            <span className={cn("h-1.5 rounded-full", i <= step ? "bg-garnet" : "bg-muted")} />
            <span className={cn("flex items-center gap-1.5 text-xs sm:text-sm", i === step ? "font-medium text-foreground" : "text-muted-foreground")}>
              {i < step ? <Check className="size-3.5 text-garnet" /> : <span>{i + 1}.</span>} {s}
            </span>
          </li>
        ))}
      </ol>

      <form onSubmit={submit} className="mt-8 rounded-3xl border bg-card p-6 sm:p-8">
        {step === 0 && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-sm" role="radiogroup" aria-label="Listing">
              {(
                [
                  ["new", "New business"],
                  ["claim", "Claim an existing listing"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={mode === v}
                  onClick={() => setMode(v)}
                  className={cn("rounded-full px-3 py-2 font-medium", mode === v ? "bg-card shadow-sm" : "text-muted-foreground")}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === "claim" ? (
              <div className="space-y-1.5">
                <Label>Which listing is yours?</Label>
                <Select value={claim || null} onValueChange={(v) => setClaim(String(v ?? ""))}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a listing">
                      {(v: string | null) => unclaimed.find((b) => b.id === v)?.name ?? "Choose a listing"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {unclaimed.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="bn">Business name</Label>
                  <Input id="bn" value={f.business_name} onChange={set("business_name")} maxLength={60} placeholder="e.g. Liwa Honey House" />
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">What kind of business?</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {KINDS.map((k) => (
                      <button
                        key={k.id}
                        type="button"
                        aria-pressed={f.kind === k.id}
                        onClick={() => setF({ ...f, kind: k.id })}
                        className={cn(
                          "rounded-xl border p-3 text-left transition-colors hover:bg-secondary/60",
                          f.kind === k.id && "border-garnet bg-garnet/[0.04] ring-1 ring-garnet",
                        )}
                      >
                        <span className="block text-sm font-medium">{k.label}</span>
                        <span className="block text-xs text-muted-foreground">{k.hint}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="space-y-1.5">
                  <Label htmlFor="bd">Describe it for visitors</Label>
                  <Textarea
                    id="bd"
                    rows={4}
                    maxLength={800}
                    value={f.description}
                    onChange={set("description")}
                    placeholder="What you make or offer, what's special about it, and what visitors can expect."
                  />
                </div>
              </>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            {mode === "new" && (
              <div className="space-y-1.5">
                <Label>Where are you?</Label>
                <LocationPicker value={loc} onChange={setLoc} />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="ph">Phone number</Label>
              <Input id="ph" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} placeholder="+971 50 123 4567" maxLength={30} />
              <p className="text-xs text-muted-foreground">Shown on your listing so visitors can call about pickups.</p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="on">Your name</Label>
              <Input id="on" value={f.name} onChange={set("name")} autoComplete="name" maxLength={48} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="oe">Email</Label>
              <Input id="oe" type="email" value={f.email} onChange={set("email")} autoComplete="email" />
              <p className="text-xs text-muted-foreground">You&apos;ll use this to sign in to your workspace.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op">Password</Label>
              <Input id="op" type="password" value={f.password} onChange={set("password")} autoComplete="new-password" minLength={8} />
            </div>
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground">Have a pilot invitation code?</summary>
              <Input className="mt-2" value={f.invite} onChange={set("invite")} placeholder="Only needed if the pilot operator gave you one" />
            </details>
          </div>
        )}

        {error && <p className="mt-5 text-sm text-destructive">{error}</p>}

        <div className="mt-8 flex items-center justify-between gap-3 border-t pt-6">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
              <ArrowLeft /> Back
            </Button>
          ) : (
            <Link href="/account?next=/business" className="text-sm text-muted-foreground hover:text-foreground">
              Already registered? Sign in
            </Link>
          )}
          {step < 2 ? (
            // Separate keys: otherwise React reuses this button as the submit button mid-click and the form submits early.
            <Button key="next" type="button" size="lg" className="rounded-full px-6" onClick={next}>
              Continue <ArrowRight />
            </Button>
          ) : (
            <Button key="submit" type="submit" size="lg" className="rounded-full px-6" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <Store />} Create my workspace
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
