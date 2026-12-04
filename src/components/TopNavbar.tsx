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
  const mobileRef = useRef<HTMLDivElement>(null);
  const mobileBtnRef = useRef<HTMLButtonElement>(null);
  const launcherBtnRef = useRef<HTMLButtonElement>(null);
  const userBtnRef = useRef<HTMLButtonElement>(null);
  const launcherOpenRef = useRef(false);
  const userOpenRef = useRef(false);

  // Auth + app catalog only need to load once; login/logout are full page loads.
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/me", {
      cache: "no-store",
      credentials: "include",
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setUser(d.authenticated ? d.user : null);
          if (d.accountsUrl) setAccountsUrl(d.accountsUrl);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingAuth(false);
      });

    fetch("/api/apps", { cache: "no-store", signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.apps)) setApps(d.apps);
      })
      .catch(() => {});

    return () => ctrl.abort();
  }, []);

  // Close every popover whenever the route changes.
  useEffect(() => {
    setLauncherOpen(false);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      const t = e.target as Node;
      if (launcherRef.current && !launcherRef.current.contains(t)) {
        setLauncherOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(t)) {
        setUserMenuOpen(false);
      }
      // The toggle button is outside the drawer; ignore it here or the
      // pointerdown-close + click-toggle pair would instantly reopen the drawer.
      if (
        mobileRef.current &&
        !mobileRef.current.contains(t) &&
        !mobileBtnRef.current?.contains(t)
      ) {
        setMobileMenuOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      // Return focus to whichever trigger owned the open popover.
      if (launcherOpenRef.current) launcherBtnRef.current?.focus();
      else if (userOpenRef.current) userBtnRef.current?.focus();
      setLauncherOpen(false);
      setUserMenuOpen(false);
      setMobileMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    launcherOpenRef.current = launcherOpen;
    userOpenRef.current = userMenuOpen;
  }, [launcherOpen, userMenuOpen]);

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
    <header className="sp-nav sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-xl">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 text-white shadow-lg shadow-indigo-500/25">
            <Headphones className="h-5 w-5" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="sp-text-primary truncate text-sm font-black tracking-tight">
                SSE SUPPORT
              </span>
              <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300 sm:inline-block">
                Help &amp; Bugs
              </span>
            </div>
            <div className="sp-text-muted truncate text-[10px]">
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
                    ? "bg-indigo-500/15 text-indigo-400"
                    : "sp-text-secondary hover:bg-indigo-500/10 hover:text-[var(--sp-text-primary)]"
                }`}
                aria-current={active ? "page" : undefined}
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
            aria-label={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="sp-icon-btn rounded-xl p-2"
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
              ref={launcherBtnRef}
              type="button"
              onClick={() => {
                setLauncherOpen((v) => !v);
                setUserMenuOpen(false);
                setMobileMenuOpen(false);
              }}
              aria-label="SSE Ecosystem Apps"
              aria-expanded={launcherOpen}
              aria-controls="sse-launcher"
              className="sp-icon-btn rounded-xl p-2"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>

            {launcherOpen && (
              <div
                id="sse-launcher"
                className="sp-menu fixed inset-x-3 top-[4.25rem] z-50 max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-2xl p-3 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-72"
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="sp-text-muted text-[10px] font-bold uppercase tracking-wider">
                    SSE Ecosystem
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold text-emerald-400">
                    Direct Support
                  </span>
                </div>
                {linkedApps.length === 0 && (
                  <div className="sp-text-muted px-1 py-4 text-center text-xs">
                    No linked apps available right now.
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {linkedApps.map((app) => (
                    <a
                      key={app.slug}
                      href={app.href || "#"}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setLauncherOpen(false)}
                      className="sp-inset flex flex-col gap-1.5 rounded-xl p-2.5 transition hover:border-indigo-500/60"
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
                        <ExternalLink className="sp-text-muted h-3 w-3" />
                      </div>
                      <div className="sp-text-primary truncate text-xs font-bold">
                        {app.name}
                      </div>
                      <div className="sp-text-muted truncate text-[10px]">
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
            <div className="sp-inset h-9 w-20 animate-pulse rounded-xl" />
          ) : user ? (
            <div ref={userMenuRef} className="relative">
              <button
                ref={userBtnRef}
                type="button"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setLauncherOpen(false);
                  setMobileMenuOpen(false);
                }}
                aria-label="Account menu"
                aria-expanded={userMenuOpen}
                aria-controls="sse-user-menu"
                className="sp-icon-btn sp-text-primary flex items-center gap-2 rounded-xl py-1.5 pl-1.5 pr-2.5 text-xs font-semibold"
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
                <ChevronDown
                  className={`sp-text-muted h-3.5 w-3.5 transition-transform ${userMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {userMenuOpen && (
                <div
                  id="sse-user-menu"
                  className="sp-menu absolute right-0 top-12 z-50 w-56 max-w-[calc(100vw-1.5rem)] rounded-2xl p-2"
                >
                  <div className="border-b border-[var(--sp-border)] px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="sp-text-primary truncate text-xs font-bold">
                        {user.name}
                      </span>
                      {user.isStaff && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-400">
                          Staff
                        </span>
                      )}
                    </div>
                    <div className="sp-text-muted truncate text-[10px]">
                      {user.email}
                    </div>
                  </div>
                  <div className="mt-1 space-y-1">
                    <Link
                      href="/tickets"
                      onClick={() => setUserMenuOpen(false)}
                      className="sp-menu-item flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      <Inbox className="h-3.5 w-3.5 text-indigo-400" />
                      My Support Tickets
                    </Link>
                    {user.isStaff && (
                      <Link
                        href="/staff"
                        onClick={() => setUserMenuOpen(false)}
                        className="sp-menu-item flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold !text-emerald-400"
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
                      className="sp-menu-item flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      SSE Accounts Profile
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10"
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
            ref={mobileBtnRef}
            type="button"
            onClick={() => {
              setMobileMenuOpen((v) => !v);
              setLauncherOpen(false);
              setUserMenuOpen(false);
            }}
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
            aria-controls="sse-mobile-nav"
            className="sp-icon-btn rounded-xl p-2 md:hidden"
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
        <div
          id="sse-mobile-nav"
          ref={mobileRef}
          className="border-t border-[var(--sp-border)] px-4 py-3 md:hidden"
        >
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
                      ? "bg-indigo-500/15 text-indigo-400"
                      : "sp-text-secondary hover:bg-indigo-500/10"
                  }`}
                  aria-current={active ? "page" : undefined}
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
