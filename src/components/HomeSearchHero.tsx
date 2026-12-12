"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";

export function HomeSearchHero() {
  const router = useRouter();
  const { setCommandOpen } = useSupportAuth();
  const [q, setQ] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = q.trim();
    if (!cleaned) {
      setCommandOpen(true);
      return;
    }
    router.push(`/kb?q=${encodeURIComponent(cleaned)}`);
  }

  return (
    <form onSubmit={onSubmit} className="relative mt-6 max-w-2xl">
      <div className="sp-input flex items-center gap-2 rounded-2xl p-1.5 pl-4 shadow-lg shadow-black/15">
        <Search className="sp-text-muted h-4.5 w-4.5 shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search help guides, 2FA recovery, Discord bots, or error codes..."
          className="sp-text-primary min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-slate-500"
        />
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="sp-inset sp-text-muted hidden shrink-0 cursor-pointer rounded-xl px-2.5 py-1.5 font-mono text-[11px] font-bold hover:text-emerald-400 sm:inline-flex"
        >
          ⌘K
        </button>
        <button
          type="submit"
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-500"
        >
          <span>Search</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </form>
  );
}
