import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { TopNavbar } from "@/components/TopNavbar";
import { CommandPalette } from "@/components/CommandPalette";

export const metadata: Metadata = {
  title: "SSE Support — Help Center, Knowledge Base, Bug Tracker & Live Status",
  description:
    "Official support center, troubleshooting guides, public bug roadmap, and live ecosystem status for SSE Accounts, GitBox, Kanban, Vault, RoleLogic, Tournament, Icons, and Nexus.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#080c14" },
    { media: "(prefers-color-scheme: light)", color: "#f6f8fb" },
  ],
};

const themeScript = `(function(){try{var m=localStorage.getItem("sse_support_theme")==="light"?"light":"dark";var r=document.documentElement;r.classList.remove("light","dark");r.classList.add(m);}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-xl focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <AuthProvider>
            <TopNavbar />
            <CommandPalette />
            <main
              id="main"
              className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8"
            >
              {children}
            </main>
            <footer className="sp-divider mt-auto border-t py-6">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs sm:flex-row sm:px-6 lg:px-8">
                <div className="sp-text-muted font-medium">
                  © {new Date().getFullYear()} SSE World · Official Support &amp; Status Portal
                </div>
                <div className="flex flex-wrap items-center gap-4 font-semibold">
                  <Link href="/kb" className="sp-text-secondary hover:text-emerald-400">
                    Help Guides
                  </Link>
                  <Link href="/bugs" className="sp-text-secondary hover:text-emerald-400">
                    Bugs &amp; Roadmap
                  </Link>
                  <Link href="/status" className="sp-text-secondary hover:text-emerald-400">
                    System Status
                  </Link>
                  <Link href="/report" className="sp-text-secondary hover:text-emerald-400">
                    Submit Ticket
                  </Link>
                </div>
              </div>
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
