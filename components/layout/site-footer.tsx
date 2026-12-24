"use client";

import Link from "next/link";
import { CompanyIntelligenceMark } from "@/components/branding/company-intelligence-mark";
import { useLang } from "@/components/LanguageProvider";

export function SiteFooter() {
  const { tr, lang } = useLang();

  return (
    <footer className="no-print border-t border-[var(--border)] bg-[var(--surface)]/70">
      <div className="container-eci py-10">
        <div className="grid gap-8 md:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))]">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <CompanyIntelligenceMark size={34} />
              <span className="leading-tight">
                <span className="block text-sm font-bold text-[var(--foreground)]">
                  Ethiopian Company Intelligence
                </span>
                <span className="block text-xs text-[var(--muted)]">
                  {lang === "am" ? "በእያንዳንዱ ንግድ ጀርባ ማስረጃ።" : "Evidence behind every business."}
                </span>
              </span>
            </Link>
            <p className="mt-4 max-w-md text-xs leading-relaxed text-[var(--muted)]">
              {tr("footerTagline")}
            </p>
          </div>

          <div>
            <h2 className="section-label">Platform</h2>
            <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
              <li><Link className="transition hover:text-[var(--foreground)]" href="/home">{tr("navHome")}</Link></li>
              <li><Link className="transition hover:text-[var(--foreground)]" href="/discover">{tr("navDiscover")}</Link></li>
              <li><Link className="transition hover:text-[var(--foreground)]" href="/compare">{tr("navCompare")}</Link></li>
              <li><Link className="transition hover:text-[var(--foreground)]" href="/graph">{tr("navGraph")}</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="section-label">Research Tools</h2>
            <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
              <li><Link className="transition hover:text-[var(--foreground)]" href="/tracker">{tr("navTracker")}</Link></li>
              <li><Link className="transition hover:text-[var(--foreground)]" href="/build">{tr("navBuild")}</Link></li>
              <li><Link className="transition hover:text-[var(--foreground)]" href="/report/midroc-ethiopia">{tr("supplierCheck")}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-5 text-xs text-[var(--muted)]">
          <span>DevFest Addis 2026 · Challenge 03</span>
          <span>Public sources only · No personal phone numbers shown</span>
        </div>
      </div>
    </footer>
  );
}
