import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { configStatus } from "@/lib/store";
import { NavLinks } from "@/components/NavLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LangToggle, LanguageProvider, T } from "@/components/LanguageProvider";

export const metadata: Metadata = {
  title: "Ethiopian Company Intelligence",
  description:
    "Sourced profiles of Ethiopia's traditional companies, built from public sources. Every fact linked to its source.",
};

export const dynamic = "force-dynamic";

const THEME_INIT_SCRIPT = `
try {
  var saved = localStorage.getItem("eci-theme");
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  if (saved === "dark" || (!saved && prefersDark)) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
} catch (_) {}
`;

function LogoMark() {
  return (
    <span
      aria-hidden
      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-700 shadow-lg shadow-teal-950/40 ring-1 ring-white/25"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="12" r="3.2" fill="#fff" />
        <circle cx="4.5" cy="6" r="1.8" fill="#f3cf8a" />
        <circle cx="19.5" cy="6.5" r="1.8" fill="#a7f3ea" />
        <circle cx="5.5" cy="18.5" r="1.8" fill="#a7f3ea" />
        <circle cx="18.5" cy="18" r="1.8" fill="#f3cf8a" />
        <path
          d="M6 7.2 9.6 10M18 7.6l-3.4 2.6M7 17.2l3-2.8M17 16.8l-2.8-2.4"
          stroke="#ffffff"
          strokeOpacity="0.75"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cfg = configStatus();
  const geminiReady = cfg.geminiConfigured;
  const searchReady = cfg.searchProvider !== "tavily-keyless";
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen">
        <LanguageProvider>
          <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-[#0a1a2f]/92 text-white shadow-lg shadow-slate-950/10 backdrop-blur-md dark:bg-[#050d17]/92 dark:shadow-black/40">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6">
              <Link href="/" className="flex items-center gap-3" aria-label="Ethiopian Company Intelligence — home">
                <LogoMark />
                <span className="leading-tight">
                  <span className="block text-[1.02rem] font-extrabold tracking-tight">
                    Ethiopian Company Intelligence
                  </span>
                  <span className="block text-[0.72rem] font-medium tracking-wide text-teal-200/90">
                    <T k="brandSubtitle" />
                  </span>
                </span>
              </Link>
              <div className="ml-auto flex flex-wrap items-center gap-1">
                <NavLinks />
                <LangToggle />
                <ThemeToggle />
              </div>
            </div>
            {!geminiReady ? (
              <div className="border-t border-amber-200/60 bg-amber-50 px-4 py-2.5 text-center text-[0.83rem] text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/60 dark:text-amber-100">
                <strong className="font-bold">Setup needed:</strong> add{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.78rem] dark:bg-amber-900/70">GEMINI_API_KEY</code> to{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.78rem] dark:bg-amber-900/70">.env.local</code> (copy{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.78rem] dark:bg-amber-900/70">.env.example</code>), then run{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.78rem] dark:bg-amber-900/70">npm run seed:profiles</code>.
                You also need <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.78rem] dark:bg-amber-900/70">EXA_API_KEY</code> for
                web search (free key at dashboard.exa.ai). Until then profiles honestly show “not found” — nothing is faked.
              </div>
            ) : !searchReady ? (
              <div className="border-t border-amber-200/60 bg-amber-50 px-4 py-2 text-center text-[0.8rem] text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/60 dark:text-amber-100">
                Web search is on the <strong className="font-bold">Tavily keyless fallback</strong> (rate-limited, often blocked).
                Add <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.75rem] dark:bg-amber-900/70">EXA_API_KEY</code> to{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.75rem] dark:bg-amber-900/70">.env.local</code> (free key at
                dashboard.exa.ai) and restart for reliable search.
              </div>
            ) : null}
          </header>
          <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
          <footer className="no-print border-t border-[var(--line)]">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-xs leading-relaxed text-[var(--muted)] sm:px-6">
              <span className="font-semibold text-[var(--ink)]">Ethiopian Company Intelligence</span>
              <span>
                <T k="footerTagline" />
              </span>
            </div>
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
