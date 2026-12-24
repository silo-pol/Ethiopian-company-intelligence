"use client";

import Link from "next/link";
import { completeness, factCount, type CompanyProfile } from "@/lib/types";
import { translateSector } from "@/lib/i18n";
import { CompanyLogo } from "@/components/branding/company-logo";
import { useLang } from "@/components/LanguageProvider";

export function CompanyCard({ company }: { company: CompanyProfile }) {
  const { lang, tr } = useLang();
  const facts = factCount(company);
  const pct = completeness(company);
  const overview = company.facts.overview[0]?.value;

  return (
    <article className="card card-hover group flex h-full flex-col p-5">
      <div className="flex items-start gap-3.5">
        <CompanyLogo name={company.name} slug={company.slug} size="md" />
        <div className="min-w-0 flex-1">
          <Link
            href={`/companies/${company.slug}`}
            className="block text-[1.02rem] font-bold leading-snug tracking-tight text-[var(--foreground)] transition group-hover:text-[var(--pine-dark)]"
          >
            {company.name}
          </Link>
          {company.amharicName && (
            <p className="mt-0.5 truncate text-sm text-[var(--muted)]">{company.amharicName}</p>
          )}
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <span className="chip chip-sector">{translateSector(company.sector, lang)}</span>
        {company.status === "built" && (
          <span className="chip chip-neutral data-label">
            {facts} {facts === 1 ? "fact" : "facts"}
          </span>
        )}
      </div>

      {overview ? (
        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-[var(--muted)]">
          {overview}
        </p>
      ) : (
        <p className="mt-3 flex-1 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 text-[0.83rem] leading-relaxed text-[var(--muted)]">
          {lang === "am"
            ? "መረጃው ገና አልተገነባም — የቀጥታ መረጃ ፍለጋ ሲጀምር ከሕዝባዊ ምንጮች ይሞላል።"
            : "Awaiting pipeline run — sourced facts will populate from public records."}
        </p>
      )}

      <div className="mt-4 border-t border-[var(--border)] pt-3.5">
        <div className="flex items-center justify-between text-xs text-[var(--muted)]">
          <span className="data-label">
            {facts > 0 ? `${facts} ${tr("sourcedFactsWord")} · ${pct}%` : "Profile pending"}
          </span>
          <div className="flex items-center gap-3">
            <Link
              href={`/report/${company.slug}`}
              className="font-semibold text-[var(--muted)] transition hover:text-[var(--foreground)]"
            >
              {tr("supplierCheck")}
            </Link>
            <Link
              href={`/companies/${company.slug}`}
              className="font-semibold text-[var(--pine-dark)] transition hover:underline"
            >
              {lang === "am" ? "ክፈት →" : "Profile →"}
            </Link>
          </div>
        </div>
        {facts > 0 && (
          <div
            className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--surface-2)]"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${company.name} profile completeness`}
          >
            <div
              className="h-full rounded-full bg-[var(--primary)] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>
    </article>
  );
}
