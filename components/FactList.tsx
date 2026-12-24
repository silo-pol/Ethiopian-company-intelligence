"use client";

import type { Fact } from "@/lib/types";
import { useLang } from "./LanguageProvider";

const CONFIDENCE_STYLES: Record<Fact["confidence"], { chip: string; dot: string }> = {
  high: {
    chip: "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-400/25",
    dot: "bg-emerald-500",
  },
  medium: {
    chip: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-400/25",
    dot: "bg-amber-500",
  },
  low: {
    chip: "bg-slate-100 text-slate-600 ring-slate-400/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-500/25",
    dot: "bg-slate-400",
  },
};

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

export function FactItem({ fact }: { fact: Fact }) {
  const { tr } = useLang();
  const conf = CONFIDENCE_STYLES[fact.confidence];
  const host = hostOf(fact.sourceUrl);

  return (
    <li className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/45 p-4">
      <div className="font-semibold leading-snug text-[var(--foreground)]">{fact.value}</div>

      <details className="group mt-2.5">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--muted)]">
          <a
            className="link-source"
            href={fact.sourceUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            {host} ↗
          </a>
          <span className="data-label">
            {fact.sourceDate === "unknown" ? "date unknown" : fact.sourceDate}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ring-1 ${conf.chip}`}
          >
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${conf.dot}`} />
            {fact.confidence}
          </span>
          <span className="ml-auto text-[0.7rem] font-medium text-[var(--pine-dark)] group-open:underline">
            Evidence quote ▾
          </span>
        </summary>
        <blockquote className="mt-2.5 border-l-2 border-[var(--primary)] bg-[var(--surface)] px-3 py-2 text-xs italic leading-relaxed text-[var(--muted)]">
          “{fact.quote}”
        </blockquote>
      </details>
    </li>
  );
}

export function FactList({ facts }: { facts: Fact[] }) {
  const { tr } = useLang();
  if (facts.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3 text-sm text-[var(--muted)]">
        <span aria-hidden>○</span>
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
