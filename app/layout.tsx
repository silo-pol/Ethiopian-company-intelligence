import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { configStatus } from "@/lib/store";

export const metadata: Metadata = {
  title: "Ethiopian Company Intelligence",
  description:
    "Sourced profiles of Ethiopia's traditional companies, built from public sources. Every fact linked to its source.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cfg = configStatus();
  const keysReady = cfg.tavilyConfigured && cfg.geminiConfigured;
  return (
    <html lang="en">
      <body>
        <header className="no-print bg-[#0b5d43] text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
            <Link href="/" className="text-lg font-bold tracking-tight">
              🇪🇹 Ethiopian Company Intelligence
            </Link>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-emerald-50">
              <Link className="hover:underline" href="/">Search</Link>
              <Link className="hover:underline" href="/compare">Compare sectors</Link>
              <Link className="hover:underline" href="/graph">Ownership map</Link>
              <Link className="hover:underline" href="/tracker">News &amp; hiring tracker</Link>
              <Link className="rounded-full bg-white px-3 py-1 font-semibold text-[#0b5d43]" href="/build">
                ＋ Build new profile
              </Link>
            </nav>
          </div>
          {!keysReady && (
            <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
              Setup needed: add <code>TAVILY_API_KEY</code> and <code>GEMINI_API_KEY</code> to{" "}
              <code>.env.local</code> (copy <code>.env.example</code>), then run{" "}
              <code>npm run seed:profiles</code>. Until then profiles honestly show “not found” — nothing is faked.
            </div>
          )}
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="no-print mx-auto max-w-6xl px-4 pb-10 text-xs text-slate-500">
          Built from public sources only. Every fact links to its source and date. Gaps are marked
          “not found in public sources” rather than guessed. No private phone numbers or personal details are shown.
        </footer>
      </body>
    </html>
  );
}
