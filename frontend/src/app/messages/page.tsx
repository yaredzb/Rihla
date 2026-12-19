"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, MessageSquare, Send } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { initials, timeAgo } from "@/lib/format";
import type { Pairing, Thread } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";

export default function MessagesPage() {
  return (
    <Suspense>
      <Messages />
    </Suspense>
  );
}

function Messages() {
  const { account, community } = useData();
  const params = useSearchParams();
  const router = useRouter();
  const selected = params.get("thread");
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await api<{ threads: Thread[]; pairings: Pairing[] }>("community/inbox");
      setThreads(r.threads);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (account) load();
  }, [account, load]);

  if (!account) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <MessageSquare className="mx-auto size-10 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-semibold">Messages</h1>
        <p className="mt-2 text-muted-foreground">Sign in to message local businesses and see their replies.</p>
        <Link href="/account?next=/messages" className={buttonVariants({ className: "mt-6" })}>
          Sign in
        </Link>
      </div>
    );
  }

  const thread = threads?.find((t) => t.id === selected);
  const bizName = (id: string) => community?.businesses.find((b) => b.id === id)?.name ?? "Business";
  const title = (t: Thread) => (account.role === "business" ? t.visitorName : bizName(t.business));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!thread || !reply.trim()) return;
    setBusy(true);
    try {
      const updated = await api<Thread>("community/messages", { thread: thread.id, text: reply });
      setThreads((ts) => ts?.map((t) => (t.id === updated.id ? updated : t)) ?? null);
      setReply("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold sm:text-3xl">Messages</h1>
      <p className="mt-1 text-muted-foreground">
        {account.role === "business" ? "Enquiries from visitors." : "Your conversations with local businesses."}
      </p>
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

      <div className="mt-6 grid min-h-[60vh] overflow-hidden rounded-xl border bg-card md:grid-cols-[300px_minmax(0,1fr)]">
        <ul className={cn("divide-y border-r", thread && "hidden md:block")} aria-label="Conversations">
          {threads === null ? (
            <li className="space-y-2 p-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </li>
          ) : threads.length === 0 ? (
            <li className="p-6 text-sm text-muted-foreground">
              No conversations yet.{" "}
              {account.role === "visitor" && "Open a business listing and select Message to start one."}
            </li>
          ) : (
            threads.map((t) => {
              const last = t.messages.at(-1);
              return (
                <li key={t.id}>
                  <button
                    onClick={() => router.push(`/messages?thread=${t.id}`)}
                    className={cn(
                      "flex w-full gap-3 p-4 text-left transition-colors hover:bg-muted/60",
                      t.id === selected && "bg-muted",
                    )}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold">
                      {initials(title(t))}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-2">
                        <span className="truncate font-medium">{title(t)}</span>
                        {last && <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(last.created)}</span>}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">{last?.text}</span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <section className={cn("flex flex-col", !thread && "hidden md:flex")}>
          {thread ? (
            <>
              <header className="flex items-center gap-3 border-b p-4">
                <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={() => router.push("/messages")} aria-label="Back to conversations">
                  <ArrowLeft />
                </Button>
                <div>
                  <p className="font-medium">{title(thread)}</p>
                  {thread.stop && <p className="text-xs text-muted-foreground">About a trip to {thread.stop}</p>}
                </div>
                {account.role === "visitor" && (
                  <Link href={`/businesses/${thread.business}`} className="ml-auto text-sm text-primary hover:underline">
                    View listing
                  </Link>
                )}
              </header>
              <ol className="flex-1 space-y-3 overflow-y-auto p-4">
                {thread.messages.map((m, i) => {
                  const own = m.role === account.role;
                  return (
                    <li key={i} className={cn("flex", own ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm",
                          own ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted",
                        )}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                        <p className={cn("mt-1 text-[11px]", own ? "text-primary-foreground/70" : "text-muted-foreground")}>
                          {m.author} · {timeAgo(m.created)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <form onSubmit={send} className="flex items-end gap-2 border-t p-3">
                <Textarea
                  rows={2}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply…"
                  aria-label="Reply"
                  className="min-h-0 flex-1 resize-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <Button type="submit" size="icon-lg" disabled={busy || !reply.trim()} aria-label="Send">
                  {busy ? <Loader2 className="animate-spin" /> : <Send />}
                </Button>
              </form>
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-sm text-muted-foreground">
              Select a conversation
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
