"use client";

import type { TrustScorecard as TrustScorecardData, SourceCategory } from "@/lib/trust";
import { useLang } from "./LanguageProvider";

const TIER_STYLES: Record<TrustScorecardData["tier"], string> = {
  strong: "bg-emerald-50 text-emerald-800 ring-emerald-600/25 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-400/30",
  moderate: "bg-sky-50 text-sky-800 ring-sky-600/25 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-400/30",
  limited: "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-400/30",
  unbuilt: "bg-slate-100 text-slate-600 ring-slate-400/25 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-500/30",
};

const CAT_COLORS: Record<SourceCategory, string> = {
  official: "bg-teal-600 dark:bg-teal-400",
  government: "bg-emerald-600 dark:bg-emerald-400",
  news: "bg-sky-600 dark:bg-sky-400",
  reference: "bg-amber-500 dark:bg-amber-400",
  other: "bg-slate-400 dark:bg-slate-500",
};

export function TrustScorecard({ data }: { data: TrustScorecardData }) {
  const { tr } = useLang();

  const tierLabel =
    data.tier === "strong"
      ? tr("trustStrong")
      : data.tier === "moderate"
        ? tr("trustModerate")
        : data.tier === "limited"
          ? tr("trustLimited")
          : tr("trustUnbuilt");

  const catLabel: Record<SourceCategory, string> = {
    official: tr("catOfficial"),
    government: tr("catGovernment"),
    news: tr("catNews"),
    reference: tr("catReference"),
    other: tr("catOther"),
  };

  const maxCat = Math.max(1, ...data.byCategory.map((c) => c.count));
  const totalFields = Math.max(1, data.corroboration.totalFields);

  return (
    <section
      aria-label={tr("trustTitle")}
      className="mt-6 rounded-[1.25rem] border border-[var(--line)] bg-[#faf8f2] p-5 dark:bg-[#102136]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-[var(--pine)]">Evidence quality</p>
          <h2 className="mt-1 text-base font-extrabold tracking-tight text-[var(--ink)]">
            {tr("trustTitle")}
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-[var(--muted)]">
            {tr("trustSubtitle")}
          </p>
        </div>
        <span className={`chip ring-1 ${TIER_STYLES[data.tier]}`}>
          {tierLabel}
          {data.uniqueDomains > 0 && ` · ${data.uniqueDomains} domains`}
        </span>
      </div>

      {/* Corroboration stacked bar */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[var(--ink)]">Field corroboration</span>
          <span className="text-[var(--muted)]">
            {data.corroboration.multiSourceFields} {tr("corroboratedFields").toLowerCase()} ·{" "}
            {data.corroboration.singleSourceFields} {tr("singleSourceFields").toLowerCase()} ·{" "}
            {data.corroboration.gapFields} {tr("gapFields").toLowerCase()}
          </span>
        </div>
        <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800" aria-hidden>
          <div
            className="h-full bg-emerald-500"
            style={{ width: `${(data.corroboration.multiSourceFields / totalFields) * 100}%` }}
          />
          <div
            className="h-full bg-sky-500"
            style={{ width: `${(data.corroboration.singleSourceFields / totalFields) * 100}%` }}
          />
          <div
            className="h-full bg-slate-300 dark:bg-slate-700"
            style={{ width: `${(data.corroboration.gapFields / totalFields) * 100}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {/* Source category breakdown */}
        <div>
          <h3 className="section-label">Source types ({data.totalSources})</h3>
          <ul className="mt-2.5 space-y-2 text-xs">
            {data.byCategory.map((c) => (
              <li key={c.key} className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-semibold text-[var(--ink)]">{catLabel[c.key]}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${CAT_COLORS[c.key]}`}
                    style={{ width: `${c.count > 0 ? Math.max(8, (c.count / maxCat) * 100) : 0}%` }}
                  />
                </div>
                <span className="w-6 text-right font-bold tabular-nums text-[var(--muted)]">{c.count}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Date freshness */}
        <div>
          <h3 className="section-label">Recency &amp; date transparency</h3>
          <div className="mt-2.5 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-[var(--line)] bg-white px-2.5 py-3 dark:bg-[#0e1d30]">
              <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                {data.freshness.recent12m}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[var(--muted)]">{tr("freshRecent")}</div>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-white px-2.5 py-3 dark:bg-[#0e1d30]">
              <div className="text-xl font-extrabold text-sky-700 dark:text-sky-300">
                {data.freshness.older}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[var(--muted)]">{tr("freshOlder")}</div>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-white px-2.5 py-3 dark:bg-[#0e1d30]">
              <div className="text-xl font-extrabold text-[var(--muted)]">
                {data.freshness.unknown}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[var(--muted)]">{tr("freshUnknown")}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
