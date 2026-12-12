"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { SupportAppInfo, SupportUser } from "@/lib/types";

interface SupportAuthContextValue {
  user: SupportUser | null;
  loading: boolean;
  accountsUrl: string;
  apps: SupportAppInfo[];
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  refreshAuth: () => Promise<void>;
  refreshApps: () => Promise<void>;
}

const SupportAuthContext = createContext<SupportAuthContextValue>({
  user: null,
  loading: true,
  accountsUrl: "https://sse-account.vercel.app",
  apps: [],
  commandOpen: false,
  setCommandOpen: () => {},
  refreshAuth: async () => {},
  refreshApps: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SupportUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountsUrl, setAccountsUrl] = useState(
    "https://sse-account.vercel.app"
  );
  const [apps, setApps] = useState<SupportAppInfo[]>([]);
  const [commandOpen, setCommandOpen] = useState(false);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/me", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const d = await res.json();
        setUser(d.authenticated ? (d.user as SupportUser) : null);
        if (d.accountsUrl) setAccountsUrl(String(d.accountsUrl));
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshApps = useCallback(async () => {
    try {
      const res = await fetch("/api/apps", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d?.apps)) setApps(d.apps as SupportAppInfo[]);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
    void refreshApps();
  }, [refreshAuth, refreshApps]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <SupportAuthContext.Provider
      value={{
        user,
        loading,
        accountsUrl,
        apps,
        commandOpen,
        setCommandOpen,
        refreshAuth,
        refreshApps,
      }}
    >
      {children}
    </SupportAuthContext.Provider>
  );
}

export function useSupportAuth() {
  return useContext(SupportAuthContext);
}
