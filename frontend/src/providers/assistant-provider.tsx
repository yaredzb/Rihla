"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { AssistantReply } from "@/lib/types";
import { useTrip } from "./trip-provider";

export type ChatTurn =
  | { id: string; role: "user"; content: string }
  | { id: string; role: "assistant"; content: string; result: AssistantReply; applied?: boolean };

type AssistantContext = {
  turns: ChatTurn[];
  pending: boolean;
  error: string | null;
  send: (text: string) => Promise<boolean>;
  /** Queue a request from another screen (e.g. the home prompt). Consumed once. */
  queue: (text: string) => void;
  takeQueued: () => string | null;
  markApplied: (id: string) => void;
  reset: () => void;
  /** Whether the assistant drawer is open. */
  open: boolean;
  setOpen: (o: boolean) => void;
  /** Open the drawer and send a request straight away. */
  ask: (text: string) => void;
};

const Ctx = createContext<AssistantContext | null>(null);
const uid = () => Math.random().toString(36).slice(2, 10);

// Conversation text stays in memory for this browser session only.
export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const { trip } = useTrip();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const queued = useRef<string | null>(null);
  const inFlight = useRef(false);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || inFlight.current) return false;
      inFlight.current = true;
      const user: ChatTurn = { id: uid(), role: "user", content };
      const history = [...turns, user];
      setTurns(history);
      setPending(true);
      setError(null);
      try {
        // The API accepts the last ten turns.
        const messages = history.slice(-10).map((t) => ({ role: t.role, content: t.content.slice(0, 2400) }));
        const result = await api<AssistantReply>("assistant", { messages, trip });
        setTurns((cur) => [...cur, { id: uid(), role: "assistant", content: result.reply, result }]);
        return true;
      } catch (e) {
        // Remove the failed user turn so it can be retried; the composer keeps the text.
        setTurns((cur) => cur.filter((t) => t.id !== user.id));
        setError((e as Error).message);
        return false;
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    },
    [turns, trip],
  );

  const value = useMemo<AssistantContext>(
    () => ({
      turns,
      pending,
      error,
      send,
      queue: (text) => {
        queued.current = text;
      },
      takeQueued: () => {
        const q = queued.current;
        queued.current = null;
        return q;
      },
      markApplied: (id) =>
        setTurns((cur) => cur.map((t) => (t.id === id && t.role === "assistant" ? { ...t, applied: true } : t))),
      reset: () => {
        setTurns([]);
        setError(null);
      },
      open,
      setOpen,
      ask: (text) => {
        setOpen(true);
        send(text);
      },
    }),
    [turns, pending, error, send, open],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAssistant() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAssistant must be used inside AssistantProvider");
  return ctx;
}
