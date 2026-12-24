"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CompanyIntelligenceMark } from "@/components/branding/company-intelligence-mark";
import { LangToggle, useLang } from "@/components/LanguageProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { StringKey } from "@/lib/i18n";

const NAV_LINKS: { href: string; labelKey: StringKey; match?: (p: string) => boolean }[] = [
  { href: "/home", labelKey: "navHome", match: (p) => p === "/home" },
  {
    href: "/discover",
    labelKey: "navDiscover",
    match: (p) => p.startsWith("/discover") || p.startsWith("/companies"),
  },
  { href: "/home#sectors", labelKey: "navSectors", match: () => false },
  { href: "/compare", labelKey: "navCompare", match: (p) => p.startsWith("/compare") },
  { href: "/graph", labelKey: "navGraph", match: (p) => p.startsWith("/graph") },
  { href: "/tracker", labelKey: "navTracker", match: (p) => p.startsWith("/tracker") },
];

export function SiteHeader({
  geminiReady,
  searchReady,
}: {
  geminiReady: boolean;
  searchReady: boolean;
}) {
  const pathname = usePathname();
  const { tr, lang } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);

  const isLanding = pathname === "/";

  function openAssistant() {
    window.dispatchEvent(new CustomEvent("eci:open-assistant"));
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-[#071421]/94 text-[#F4F7FA] backdrop-blur-md">
      <div className="container-eci flex h-[68px] items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          className="flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3"
          aria-label="Ethiopian Company Intelligence — home"
        >
          <CompanyIntelligenceMark size={36} />
          <span className="leading-tight">
            <span className="block whitespace-nowrap text-[0.95rem] font-bold tracking-tight text-[#F4F7FA] sm:hidden">
              ECI
            </span>
            <span className="hidden whitespace-nowrap text-[0.95rem] font-bold tracking-tight text-[#F4F7FA] sm:block">
              Ethiopian Company Intelligence
            </span>
            <span className="hidden whitespace-nowrap text-[0.69rem] font-medium text-[#56D6C2] sm:block">
              {lang === "am" ? "በእያንዳንዱ ንግድ ጀርባ ማስረጃ።" : "Evidence behind every business."}
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        {!isLanding ? (
          <nav aria-label="Primary" className="hidden items-center gap-0.5 text-[0.8rem] xl:flex">
            {NAV_LINKS.map((l) => {
              const active = l.match ? l.match(pathname) : pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "whitespace-nowrap rounded-full bg-white/12 px-2.5 py-1.5 font-semibold text-white ring-1 ring-white/20"
                      : "whitespace-nowrap rounded-full px-2.5 py-1.5 font-medium text-[#A8B8C8] transition hover:bg-white/8 hover:text-white"
                  }
                >
                  {l.labelKey === "navDiscover" && lang === "en"
                    ? "Discover"
                    : l.labelKey === "navGraph" && lang === "en"
                      ? "Ownership"
                      : l.labelKey === "navTracker" && lang === "en"
                        ? "Tracker"
                        : tr(l.labelKey)}
                </Link>
              );
            })}
          </nav>
        ) : (
          <nav aria-label="Landing" className="hidden items-center gap-1 text-sm md:flex">
            <Link
              href="/#principles"
              className="whitespace-nowrap rounded-full px-3 py-1.5 font-medium text-[#A8B8C8] transition hover:text-white"
            >
              {lang === "am" ? "መርሆዎች" : "Principles"}
            </Link>
            <Link
              href="/#featured"
              className="whitespace-nowrap rounded-full px-3 py-1.5 font-medium text-[#A8B8C8] transition hover:text-white"
            >
              {lang === "am" ? "ኩባንያዎች" : "Companies"}
            </Link>
            <Link
              href="/#how-it-works"
              className="whitespace-nowrap rounded-full px-3 py-1.5 font-medium text-[#A8B8C8] transition hover:text-white"
            >
              {lang === "am" ? "እንዴት ይሠራል" : "How it works"}
            </Link>
            <Link
              href="/home"
              className="whitespace-nowrap rounded-full px-3 py-1.5 font-medium text-[#A8B8C8] transition hover:text-white"
            >
              {tr("navHome")}
            </Link>
          </nav>
        )}

        {/* Right utility actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          {!isLanding && (
            <button
              type="button"
              onClick={openAssistant}
              className="hidden h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#19C6AD]/40 bg-[#19C6AD]/12 px-3 text-xs font-semibold text-[#56D6C2] transition hover:bg-[#19C6AD]/22 sm:inline-flex"
              aria-label={tr("assistantTitle")}
            >
              <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C6AD]" />
              {tr("assistantLabel")}
            </button>
          )}
          <LangToggle />
          <ThemeToggle />
          <div className="hidden sm:block">
            <Link
              href={isLanding ? "/home" : "/build"}
              className="btn btn-gold !px-4 !py-2 text-xs"
            >
              {isLanding ? tr("landPrimaryCta") : tr("navBuild")}
            </Link>
          </div>

          {/* Mobile drawer toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/8 text-white transition hover:bg-white/16 xl:hidden"
          >
            {menuOpen ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div className="border-t border-white/10 bg-[#0B1C2E] px-4 py-4 xl:hidden">
          <nav aria-label="Mobile" className="container-eci flex flex-col gap-1 !px-0">
            {NAV_LINKS.map((l) => {
              const active = l.match ? l.match(pathname) : pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className={
                    active
                      ? "rounded-xl bg-white/12 px-4 py-2.5 text-sm font-semibold text-white"
                      : "rounded-xl px-4 py-2.5 text-sm font-medium text-[#A8B8C8] hover:bg-white/8 hover:text-white"
                  }
                >
                  {tr(l.labelKey)}
                </Link>
              );
            })}
            <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3">
              <Link
                href="/build"
                onClick={() => setMenuOpen(false)}
                className="btn btn-gold flex-1 text-sm"
              >
                {tr("navBuild")}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openAssistant();
                }}
                className="btn glass text-sm text-[#56D6C2]"
              >
                {tr("assistantLabel")}
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Subtle environment notice only inside workspace routes */}
      {!isLanding && (!geminiReady || !searchReady) && (
        <div className="border-t border-amber-400/25 bg-[#1C1A11] px-4 py-2 text-center text-[0.78rem] text-amber-200">
          {!geminiReady ? (
            <>
              <strong className="font-semibold text-amber-100">Live extraction offline:</strong>{" "}
              <code className="rounded bg-white/10 px-1 font-mono text-[0.72rem]">GEMINI_API_KEY</code>{" "}
              and{" "}
              <code className="rounded bg-white/10 px-1 font-mono text-[0.72rem]">EXA_API_KEY</code>{" "}
              are not set in <code className="font-mono text-[0.72rem]">.env.local</code>. Existing
              empty states are shown honestly — nothing is fabricated.
            </>
          ) : (
            <>
              Web search is on the <strong className="font-semibold text-amber-100">Tavily keyless fallback</strong>.
              Add <code className="rounded bg-white/10 px-1 font-mono text-[0.72rem]">EXA_API_KEY</code>{" "}
              for reliable live profile builds.
            </>
          )}
        </div>
      )}
    </header>
  );
}
