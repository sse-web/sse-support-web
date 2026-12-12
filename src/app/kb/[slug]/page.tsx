"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Headphones,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type { KbArticleDTO } from "@/lib/types";

function renderFormattedContent(raw: string) {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  return lines.map((line, idx) => {
    const t = line.trim();
    if (!t) return <div key={idx} className="h-2.5" />;
    if (t.startsWith("## ")) {
      return (
        <h2 key={idx} className="sp-text-primary mt-5 mb-2 text-base font-black">
          {t.slice(3)}
        </h2>
      );
    }
    if (t.startsWith("> ")) {
      return (
        <blockquote
          key={idx}
          className="sp-inset my-3 rounded-xl border-l-4 border-emerald-500 px-4 py-3 text-xs leading-relaxed text-emerald-300"
        >
          {t.slice(2)}
        </blockquote>
      );
    }
    if (/^[-*]\s+/.test(t) || /^\d+\.\s+/.test(t)) {
      return (
        <div
          key={idx}
          className="sp-text-secondary flex items-start gap-2 pl-2 text-sm leading-relaxed"
        >
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
          <span>{t.replace(/^([-*]|\d+\.)\s+/, "")}</span>
        </div>
      );
    }
    return (
      <p key={idx} className="sp-text-secondary text-sm leading-relaxed">
        {t}
      </p>
    );
  });
}

export default function KbArticlePage() {
  const params = useParams<{ slug: string }>();
  const slug = decodeURIComponent(params?.slug || "");
  const [article, setArticle] = useState<KbArticleDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState<"yes" | "no" | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/kb/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setArticle((d?.article as KbArticleDTO) || null))
      .catch(() => setArticle(null))
      .finally(() => setLoading(false));
  }, [slug]);

  async function submitVote(helpful: boolean) {
    if (!article || voted) return;
    setVoted(helpful ? "yes" : "no");
    const res = await fetch(`/api/kb/${encodeURIComponent(article.slug)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ helpful }),
    });
    if (res.ok) {
      const j = await res.json();
      setArticle((prev) =>
        prev
          ? {
              ...prev,
              helpfulYes: Number(j.helpfulYes ?? prev.helpfulYes),
              helpfulNo: Number(j.helpfulNo ?? prev.helpfulNo),
            }
          : prev
      );
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="sp-card h-10 w-40 animate-pulse rounded-xl" />
        <div className="sp-card h-80 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="sp-card mx-auto mt-10 max-w-md space-y-3 rounded-3xl p-8 text-center">
        <BookOpen className="mx-auto h-9 w-9 text-sky-400" />
        <h1 className="sp-text-primary text-lg font-black">Guide Not Found</h1>
        <Link
          href="/kb"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Help Guides
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/kb"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Help Guides
      </Link>

      <article className="sp-card space-y-5 rounded-3xl p-6 sm:p-8">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold text-sky-400">
              {article.category}
            </span>
            <Link
              href={`/p/${encodeURIComponent(article.appSlug)}`}
              className="sp-inset sp-text-secondary rounded-md px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase hover:border-emerald-500/50 hover:text-emerald-400"
            >
              {article.appSlug}
            </Link>
            <span className="sp-text-muted ml-auto inline-flex items-center gap-1 text-[11px]">
              <Eye className="h-3.5 w-3.5" />
              {article.views} views
            </span>
          </div>

          <h1 className="sp-text-primary text-2xl font-black tracking-tight sm:text-3xl">
            {article.title}
          </h1>
          <p className="sp-text-muted text-sm">{article.summary}</p>
        </div>

        <div className="sp-divider space-y-1.5 border-t pt-5">
          {renderFormattedContent(article.content)}
        </div>

        {article.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {article.tags.map((t) => (
              <span
                key={t}
                className="sp-inset sp-text-muted rounded-lg px-2 py-0.5 font-mono text-[10px]"
              >
                #{t}
              </span>
            ))}
          </div>
        )}

        <div className="sp-inset flex flex-col items-start justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
          <div>
            <div className="sp-text-primary text-xs font-extrabold">
              {voted ? "Thanks for your feedback!" : "Was this guide helpful?"}
            </div>
            <div className="sp-text-muted text-[11px]">
              {article.helpfulYes} found this helpful
            </div>
          </div>

          {voted ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Recorded
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void submitVote(true)}
                className="sp-card sp-text-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition hover:border-emerald-500 hover:text-emerald-400"
              >
                <ThumbsUp className="h-3.5 w-3.5 text-emerald-400" />
                Yes ({article.helpfulYes})
              </button>
              <button
                type="button"
                onClick={() => void submitVote(false)}
                className="sp-card sp-text-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition hover:border-rose-500 hover:text-rose-400"
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                No
              </button>
            </div>
          )}
        </div>
      </article>

      <div className="sp-card flex flex-col items-start justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Headphones className="h-5 w-5" />
          </span>
          <div>
            <div className="sp-text-primary text-sm font-extrabold">
              Still stuck on this?
            </div>
            <div className="sp-text-muted text-xs">
              Open a tracked ticket directly with our engineering team.
            </div>
          </div>
        </div>
        <Link
          href={`/report?app=${encodeURIComponent(article.appSlug)}&type=support`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500"
        >
          Contact Support
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
