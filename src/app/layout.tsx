import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { TopNavbar } from "@/components/TopNavbar";

export const metadata: Metadata = {
  title: "SSE Support — Bug Tracker & Ecosystem Help Center",
  description:
    "Report bugs, track known issues, and get official support for SSE Accounts, SSE Vault, SSE RoleLogic, SSE Tournament, and SSE Nexus.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <ThemeProvider>
          <TopNavbar />
          <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
