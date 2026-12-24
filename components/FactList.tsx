"use client";

import type { Fact } from "@/lib/types";
import { useLang } from "./LanguageProvider";

const CONFIDENCE_STYLES: Record<Fact["confidence"], string> = {
  high: "bg-emerald-50 text-emerald-800 ring-emerald-600/25 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-400/30",
  medium: "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-400/30",
  low: "bg-slate-100 text-slate-600 ring-slate-400/25 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-500/30",
};

export function FactItem({ fact }: { fact: Fact }) {
  const { tr } = useLang();
  return (
    <li className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-[var(--shadow-card)] dark:bg-[#13253b]">
      <div className="font-semibold leading-snug text-[var(--ink)]">{fact.value}</div>
      <blockquote className="mt-2.5 border-l-[3px] border-teal-500/60 bg-[#f4faf8] py-1.5 pl-3 pr-2 text-sm italic leading-relaxed text-slate-600 dark:bg-teal-950/35 dark:text-slate-300">
        “{fact.quote}”
      </blockquote>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--muted)]">
        <a className="link-source" href={fact.sourceUrl} target="_blank" rel="noreferrer">
          {tr("sourceWord")}
        </a>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden>🗓</span>
          {fact.sourceDate === "unknown" ? "date unknown" : fact.sourceDate}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ring-1 ${CONFIDENCE_STYLES[fact.confidence]}`}
        >
          <span
            aria-hidden
            className={
              fact.confidence === "high"
                ? "h-1.5 w-1.5 rounded-full bg-emerald-500"
                : fact.confidence === "medium"
                  ? "h-1.5 w-1.5 rounded-full bg-amber-500"
                  : "h-1.5 w-1.5 rounded-full bg-slate-400"
            }
          />
          {fact.confidence} confidence
        </span>
      </div>
    </li>
  );
}

export function FactList({ facts }: { facts: Fact[] }) {
  const { tr } = useLang();
  if (facts.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-2xl border border-dashed border-[var(--line)] bg-[#faf8f2] px-4 py-3.5 text-sm italic text-[var(--muted)] dark:bg-[#13253b]">
        <span aria-hidden className="not-italic">○</span>
        {tr("notFound")}
      </p>
    );
  }
  return (
    <ul className="space-y-2.5">
      {facts.map((f, i) => (
        <FactItem key={i} fact={f} />
      ))}
    </ul>
  );
}
