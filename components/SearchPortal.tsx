"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { factCount, type CompanyProfile } from "@/lib/types";
import { matchesQuery } from "@/lib/normalize";
import { translateSector } from "@/lib/i18n";
import { useLang } from "./LanguageProvider";
import { CompanyCard } from "@/components/companies/company-card";

export function SearchPortal({
  companies,
  initialQuery = "",
  initialSector = "All sectors",
}: {
  companies: CompanyProfile[];
  initialQuery?: string;
  initialSector?: string;
}) {
  const { lang, tr } = useLang();
  const sectors = useMemo(
    () => ["All sectors", ...new Set(companies.map((c) => c.sector))],
    [companies],
  );
  const [query, setQuery] = useState(initialQuery);
  const [sector, setSector] = useState(
    sectors.includes(initialSector) ? initialSector : "All sectors",
  );

  const results = useMemo(
    () =>
      companies.filter(
        (c) =>
          (sector === "All sectors" || c.sector === sector) &&
          matchesQuery(query, [c.name, c.amharicName, c.sector, ...c.aliases]),
      ),
    [companies, sector, query],
  );

  const totalFacts = companies.reduce((n, c) => n + factCount(c), 0);

  return (
    <div>
      {/* ---------- Workspace Search Header ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-[var(--pine)]">{tr("navDiscover")}</p>
          <h1 className="page-title mt-1.5">
            {lang === "am" ? "ኩባንያዎችን ይፈልጉ እና ያጣሩ" : "Company Directory"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
            {lang === "am"
              ? "በእንግሊዝኛ ወይም በአማርኛ ይፈልጉ። እያንዳንዱ መረጃ ከምንጩ ጋር ይገናኛል።"
              : "Search in English or Amharic with alias and Ethiopic homophone matching. Every fact links to its public source."}
          </p>
        </div>
        <Link href="/build" className="btn btn-gold text-sm">
          <span aria-hidden>＋</span> {tr("buildNewBtn")}
        </Link>
      </div>

      {/* ---------- Filter bar ---------- */}
      <div className="card mt-6 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">{tr("searchPlaceholder")}</span>
            <span
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                <path d="m20 20-3.8-3.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr("searchPlaceholder")}
              className="input !py-2.5 !pl-10 !pr-10"
              aria-label={tr("searchPlaceholder")}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full px-1.5 py-0.5 text-xs text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
              >
                ✕
              </button>
            )}
          </label>
          {sector !== "All sectors" && (
            <Link
              href={`/compare?sector=${encodeURIComponent(sector)}`}
              className="btn btn-ghost shrink-0 !py-2.5 text-xs"
            >
              {lang === "am" ? "በዘርፍ አወዳድር →" : "Compare sector →"}
            </Link>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by sector">
          {sectors.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSector(s)}
              aria-pressed={sector === s}
              className={
                sector === s
                  ? "cursor-pointer rounded-full bg-[#071421] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm dark:bg-[#19C6AD] dark:text-[#071421]"
                  : "cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--muted)] transition hover:border-[var(--primary)] hover:text-[var(--foreground)]"
              }
            >
              {translateSector(s, lang)}
            </button>
          ))}
          <span className="ml-auto text-xs text-[var(--muted)]" role="status">
            <span className="data-label font-semibold text-[var(--foreground)]">
              {results.length}
            </span>{" "}
            {tr("ofLabel")} {companies.length} {tr("companiesWord")}
            {totalFacts > 0 ? ` · ${totalFacts} ${tr("sourcedFactsWord")}` : ""}
          </span>
        </div>
      </div>

      {/* ---------- Results grid ---------- */}
      {results.length === 0 ? (
        <div className="card mt-6 border-dashed p-10 text-center">
          <p className="text-lg font-bold text-[var(--foreground)]">
            {tr("noProfileYet")} “{query}”.
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--muted)]">
            {lang === "am"
              ? "በቀጥታ ከሕዝባዊ ምንጮች በአንድ ደቂቃ ውስጥ መረጃ መፍጠር ይችላሉ — እያንዳንዱ መረጃ ምንጭ አለው።"
              : "Build a sourced profile live from public sources in about a minute — every fact carries its URL, date, and quote."}
          </p>
          <Link
            href={`/build?name=${encodeURIComponent(query)}`}
            className="btn btn-primary mt-5 text-sm"
          >
            {tr("buildNewBtn")} — “{query}” →
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((c) => (
            <li key={c.slug}>
              <CompanyCard company={c} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
