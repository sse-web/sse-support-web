"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bug,
  ChevronDown,
  ExternalLink,
  Globe,
  Headphones,
  Inbox,
  LayoutGrid,
  LifeBuoy,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  Wrench,
  X,
} from "lucide-react";
import { useThemeMode } from "@/components/ThemeProvider";
import type { SupportAppInfo, SupportUser } from "@/lib/types";

export function TopNavbar() {
  const pathname = usePathname();
  const { mode, toggleMode } = useThemeMode();

  const [user, setUser] = useState<SupportUser | null>(null);
  const [accountsUrl, setAccountsUrl] = useState("https://sse-account.vercel.app");
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [apps, setApps] = useState<SupportAppInfo[]>([]);

  const [launcherOpen, setLauncherOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const launcherRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/me", { cache: "no-store", credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setUser(d.authenticated ? d.user : null);
          if (d.accountsUrl) setAccountsUrl(d.accountsUrl);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingAuth(false));

    fetch("/api/apps", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.apps)) setApps(d.apps);
      })
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (launcherRef.current && !launcherRef.current.contains(e.target as Node)) {
        setLauncherOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLauncherOpen(false);
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  async function handleLogout() {
    setUserMenuOpen(false);
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(
      () => {}
    );
    setUser(null);
    window.location.assign("/");
  }

  const navLinks = [
    { href: "/", label: "Help Hub", icon: LifeBuoy, exact: true },
    { href: "/report", label: "Report / Ticket", icon: Plus, exact: false },
    { href: "/bugs", label: "Known Bugs", icon: Bug, exact: false },
    { href: "/tickets", label: "My Tickets", icon: Inbox, exact: false },
    ...(user?.isStaff
      ? [{ href: "/staff", label: "Staff Desk", icon: Wrench, exact: false }]
      : []),
  ];

  const linkedApps = apps.filter((a) => Boolean(a.href));

  return (
    <header className="sticky top-0 z-40 border-b border-indigo-500/15 bg-[#070b14]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 text-white shadow-lg shadow-indigo-500/25">
            <Headphones className="h-5 w-5" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-black tracking-tight text-white">
                SSE SUPPORT
              </span>
              <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300 sm:inline-block">
                Help &amp; Bugs
              </span>
            </div>
            <div className="truncate text-[10px] text-slate-400">
              SSE Ecosystem Help Center
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-500/20 text-indigo-300"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleMode}
            aria-label="Toggle theme"
            className="rounded-xl border border-slate-800 bg-slate-900/90 p-2 text-slate-300 transition hover:border-indigo-500/60 hover:text-white"
          >
            {mode === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-400" />
            )}
          </button>

          {/* SSE Ecosystem App Launcher */}
          <div ref={launcherRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setLauncherOpen((v) => !v);
                setUserMenuOpen(false);
              }}
              aria-label="SSE Ecosystem Apps"
              className={`rounded-xl border p-2 transition ${
                launcherOpen
                  ? "border-indigo-500 bg-indigo-500/20 text-indigo-300"
                  : "border-slate-800 bg-slate-900/90 text-slate-300 hover:border-indigo-500/60 hover:text-white"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>

            {launcherOpen && (
              <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-slate-700/80 bg-[#0b1124] p-3 shadow-2xl">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    SSE Ecosystem
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
                    Direct Support
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {linkedApps.map((app) => (
                    <a
                      key={app.slug}
                      href={app.href || "#"}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setLauncherOpen(false)}
                      className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 transition hover:border-indigo-500/60"
                    >
                      <div className="flex items-center justify-between">
                        {app.icon ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={app.icon}
                            alt={app.name}
                            className="h-7 w-7 rounded-lg object-cover"
                          />
                        ) : (
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor: `${app.accent}22`,
                              color: app.accent,
                            }}
                          >
                            <Globe className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <ExternalLink className="h-3 w-3 text-slate-500" />
                      </div>
                      <div className="truncate text-xs font-bold text-white">
                        {app.name}
                      </div>
                      <div className="truncate text-[10px] text-slate-400">
                        {app.badge}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Auth Pill */}
          {loadingAuth ? (
            <div className="h-9 w-20 animate-pulse rounded-xl bg-slate-800" />
          ) : user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setLauncherOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 py-1.5 pl-1.5 pr-2.5 text-xs font-semibold text-white transition hover:border-indigo-500/60"
              >
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt={user.name}
                    className="h-6 w-6 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-[10px] font-black">
                    {user.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[100px] truncate sm:inline">
                  {user.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-slate-700/80 bg-[#0b1124] p-2 shadow-2xl">
                  <div className="border-b border-slate-800 px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-white">
                        {user.name}
                      </span>
                      {user.isStaff && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                          Staff
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[10px] text-slate-400">
                      {user.email}
                    </div>
                  </div>
                  <div className="mt-1 space-y-1">
                    <Link
                      href="/tickets"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800/80"
                    >
                      <Inbox className="h-3.5 w-3.5 text-indigo-400" />
                      My Support Tickets
                    </Link>
                    {user.isStaff && (
                      <Link
                        href="/staff"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-slate-800/80"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        Staff Desk &amp; Links
                      </Link>
                    )}
                    <a
                      href={`${accountsUrl}/account`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800/80"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      SSE Accounts Profile
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <a
              href={`/api/auth/login?next=${encodeURIComponent(pathname || "/tickets")}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </a>
          )}

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="rounded-xl border border-slate-800 bg-slate-900/90 p-2 text-slate-300 md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Nav */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-800 bg-[#070b14] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold ${
                    active
                      ? "bg-indigo-600/20 text-indigo-300"
                      : "text-slate-300 hover:bg-slate-800/80"
                  }`}
                >
                  <Icon className="h-4 w-4" />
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
