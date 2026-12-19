"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { Account, AppState, Business, Community, Place } from "@/lib/types";

type DataContext = {
  state: AppState | null;
  community: Community | null;
  account: Account | null;
  error: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
  refreshCommunity: () => Promise<void>;
  setAccount: (a: Account | null) => void;
  place: (id: string) => Place | undefined;
  business: (id: string) => Business | undefined;
  town: (i: number) => string;
};

const Ctx = createContext<DataContext | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [community, setCommunity] = useState<Community | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshCommunity = useCallback(async () => {
    const c = await api<Community>("community");
    setCommunity(c);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [s, c] = await Promise.all([api<AppState>("state"), api<Community>("community")]);
      setState(s);
      setCommunity(c);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<DataContext>(
    () => ({
      state,
      community,
      account: community?.account ?? null,
      error,
      loading,
      refresh,
      refreshCommunity,
      setAccount: (a) => setCommunity((c) => (c ? { ...c, account: a } : c)),
      place: (id) => state?.places[id],
      business: (id) => community?.businesses.find((b) => b.id === id),
      town: (i) => state?.towns[i] ?? "",
    }),
    [state, community, error, loading, refresh, refreshCommunity],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}
