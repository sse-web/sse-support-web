"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Eye,
  Search,
  ThumbsUp,
  X,
} from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";
import { Select, type SelectOption } from "@/components/Select";
import { useDebouncedValue } from "@/lib/hooks";
import type { KbArticleDTO } from "@/lib/types";

function KbDirectoryInner() {
  const sp = useSearchParams();
  const { apps } = useSupportAuth();
  const [articles, setArticles] = useState<KbArticleDTO[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState(sp.get("q") || "");
  const [appFilter, setAppFilter] = useState(sp.get("app") || "all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const debounced = useDebouncedValue(query, 240);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    const qs = new URLSearchParams();
    if (appFilter !== "all") qs.set("app", appFilter);
    if (categoryFilter !== "all") qs.set("category", categoryFilter);
    if (debounced.trim()) qs.set("q", debounced.trim());

    fetch(`/api/kb?${qs.toString()}`, {
      cache: "no-store",
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setArticles((d.articles || []) as KbArticleDTO[]);
          if (Array.isArray(d.categories) && categoryFilter === "all") {
            setCategories(d.categories as string[]);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [appFilter, categoryFilter, debounced]);

  const appOptions = useMemo<SelectOption[]>(
    () => [
      { value: "all", label: "All SSE Apps" },
      ...apps.map((a) => ({ value: a.slug, label: a.name, description: a.badge })),
    ],
    [apps]
  );

  return (
    <div className="space-y-6">
      <section className="sp-hero rounded-3xl p-6 sm:p-8">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-400">
            <BookOpen className="h-3 w-3" />
            Knowledge Base
          </span>
          <h1 className="sp-text-primary text-2xl font-black tracking-tight sm:text-3xl">
            SSE Help Guides &amp; Troubleshooting
          </h1>
          <p className="sp-text-secondary text-xs leading-relaxed sm:text-sm">
            Step-by-step solutions for SSE Accounts, Vault, GitBox, Kanban,
            RoleLogic, and Tournament.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-4 w-4" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guides, errors, or keywords..."
              className="sp-input w-full rounded-xl py-2 pl-9 pr-8 text-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="sp-text-muted absolute right-2.5 top-2 p-0.5 hover:text-emerald-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="sm:col-span-3">
            <Select
              value={appFilter}
              onChange={setAppFilter}
              options={appOptions}
              placeholder="Filter by app"
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[
                { value: "all", label: "All Categories" },
                ...categories.map((c) => ({ value: c, label: c })),
              ]}
              placeholder="Category"
            />
          </div>
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="sp-card h-36 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="sp-card rounded-3xl p-10 text-center">
          <BookOpen className="mx-auto h-9 w-9 text-sky-400" />
          <div className="sp-text-primary mt-3 text-sm font-extrabold">
            No matching guides found
          </div>
          <p className="sp-text-muted mt-1 text-xs">
            Can&apos;t find the answer? Open a ticket and SSE Staff will help
            directly.
          </p>
          <Link
            href={`/report?type=support${query ? `&title=${encodeURIComponent(query)}` : ""}`}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500"
          >
            Ask SSE Support
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {articles.map((art) => (
            <Link
              key={art.slug}
              href={`/kb/${encodeURIComponent(art.slug)}`}
              className="sp-card group flex flex-col justify-between gap-4 rounded-2xl p-5 transition duration-150 hover:-translate-y-0.5 hover:border-emerald-500/50"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-400">
                    {art.category}
                  </span>
                  <span className="sp-inset sp-text-muted rounded-md px-2 py-0.5 font-mono text-[10px] uppercase">
                    {art.appSlug}
                  </span>
                </div>
                <h2 className="sp-text-primary text-base font-extrabold transition group-hover:text-emerald-400">
                  {art.title}
                </h2>
                <p className="sp-text-muted line-clamp-2 text-xs leading-relaxed">
                  {art.summary}
                </p>
              </div>

              <div className="sp-divider flex items-center justify-between gap-2 border-t pt-3 text-[11px]">
                <div className="sp-text-muted flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="h-3 w-3 text-emerald-400" />
                    {art.helpfulYes} helpful
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {art.views}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                  Read Guide
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function KbDirectoryPage() {
  return (
    <Suspense
      fallback={<div className="sp-card h-64 animate-pulse rounded-3xl" />}
    >
      <KbDirectoryInner />
    </Suspense>
  );
}
