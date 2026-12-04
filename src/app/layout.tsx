import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { TopNavbar } from "@/components/TopNavbar";

export const metadata: Metadata = {
  title: "SSE Support — Bug Tracker & Ecosystem Help Center",
  description:
    "Report bugs, track known issues, and get official support for SSE Accounts, SSE Vault, SSE RoleLogic, SSE Tournament, and SSE Nexus.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070b14" },
    { media: "(prefers-color-scheme: light)", color: "#f1f5f9" },
  ],
};

// Runs before first paint so light-theme users never see a dark flash.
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
      <body className="min-h-screen antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <TopNavbar />
          <main
            id="main"
            className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8"
          >
            {children}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
