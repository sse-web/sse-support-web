"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Headphones, LogIn, ShieldCheck } from "lucide-react";

function SignInInner() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const next = searchParams.get("next") || "/tickets";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center py-8">
      <div className="sp-card w-full space-y-5 rounded-3xl p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 text-white shadow-lg shadow-indigo-500/30">
          <Headphones className="h-7 w-7" />
        </div>

        <div>
          <h1 className="sp-text-primary text-2xl font-black">
            Sign in to SSE Support
          </h1>
          <p className="sp-text-muted mt-1.5 text-xs leading-relaxed">
            Sign in once with your central <strong>SSE Account</strong> to
            submit bug reports, get email replies, and track all your support
            tickets in one place.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 text-left text-xs text-rose-400">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <a
          href={`/api/auth/login?next=${encodeURIComponent(next)}`}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
        >
          <LogIn className="h-4 w-4" />
          Continue with SSE Accounts
        </a>

        <div className="sp-inset sp-text-muted flex items-center justify-center gap-2 rounded-2xl px-3.5 py-2.5 text-[11px]">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>OAuth 2.1 PKCE · Returns directly to your ticket form</span>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="sp-text-muted py-24 text-center text-sm">
          Loading sign-in...
        </div>
      }
    >
      <SignInInner />
    </Suspense>
  );
}
