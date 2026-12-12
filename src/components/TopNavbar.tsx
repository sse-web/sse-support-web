"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  Bug,
  Inbox,
  LifeBuoy,
  LogIn,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  Wrench,
  X,
} from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";
import { AppLauncher } from "@/components/AppLauncher";
import { UserAvatarMenu } from "@/components/UserAvatarMenu";
import { useThemeMode } from "@/components/ThemeProvider";

export function TopNavbar() {
  const pathname = usePathname();
  const { mode, toggleMode } = useThemeMode();
  const { user, loading, setCommandOpen } = useSupportAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const navLinks = [
    { href: "/kb", label: "Guides", icon: BookOpen },
    { href: "/bugs", label: "Bugs & Roadmap", icon: Bug },
    { href: "/status", label: "Status", icon: Activity },
    ...(user ? [{ href: "/tickets", label: "My Tickets", icon: Inbox }] : []),
    ...(user?.isStaff
      ? [{ href: "/staff", label: "Staff Desk", icon: Wrench }]
      : []),
  ];

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));

  return (
    <header className="sp-nav sticky top-0 z-40">
      <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-2 px-3.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2.5 no-underline"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25">
              <LifeBuoy className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="sp-text-primary text-sm font-black tracking-tight">
                SSE Support
              </div>
              <div className="sp-text-muted hidden text-[10px] font-semibold sm:block">
                Help · Bugs · Status
              </div>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "sp-text-secondary hover:bg-emerald-500/10 hover:text-emerald-400"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Search help center"
            className="sp-icon-btn inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-2.5 text-xs font-semibold sm:px-3"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="sp-text-muted hidden md:inline">Search...</span>
            <kbd className="sp-inset sp-text-muted hidden rounded px-1.5 py-0.5 font-mono text-[10px] font-bold md:inline">
              ⌘K
            </kbd>
          </button>

          <Link
            href="/report"
            className="hidden items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-500 sm:inline-flex"
          >
            <Plus className="h-3.5 w-3.5" />
            New Ticket
          </Link>

          <AppLauncher />

          <button
            type="button"
            onClick={toggleMode}
            aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}
            title="Toggle theme"
            className="sp-icon-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            {mode === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
          </button>

          {loading ? (
            <div className="h-9 w-9 animate-pulse rounded-full bg-slate-700/40" />
          ) : user ? (
            <UserAvatarMenu />
          ) : (
            <Link
              href={`/sign-in?next=${encodeURIComponent(pathname || "/")}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-extrabold text-white ring-1 ring-slate-700 transition hover:bg-emerald-600 hover:ring-emerald-500"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="sp-icon-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="sp-divider sp-card-solid sp-pop-in border-t px-4 pb-4 pt-3 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            <Link
              href="/report"
              className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white"
            >
              <Plus className="h-4 w-4" />
              New Support Ticket / Bug Report
            </Link>
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold ${
                    active
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                      : "sp-inset sp-text-primary"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-emerald-400" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
