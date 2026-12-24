import Link from "next/link";
import { getAllProfiles } from "@/lib/store";
import type { FactField } from "@/lib/types";
import { T } from "@/components/LanguageProvider";

export const dynamic = "force-dynamic";

const TRACKED: { key: FactField; label: string; icon: string; disc: string }[] = [
  { key: "news", label: "News", icon: "📰", disc: "bg-sky-100 ring-sky-600/20 dark:bg-sky-900/40 dark:ring-sky-400/25" },
  { key: "hiring", label: "Hiring", icon: "🧑‍💼", disc: "bg-emerald-100 ring-emerald-600/20 dark:bg-emerald-900/40 dark:ring-emerald-400/25" },
  { key: "expansion", label: "Expansion", icon: "🏭", disc: "bg-amber-100 ring-amber-600/25 dark:bg-amber-900/40 dark:ring-amber-400/25" },
];

/** Company news / hiring / expansion tracker, from dated sourced facts only. */
export default async function TrackerPage() {
  const companies = await getAllProfiles();
  const items = companies.flatMap((c) =>
    TRACKED.flatMap((t) =>
      c.facts[t.key].map((fact) => ({ company: c, kind: t, fact })),
    ),
  );
  items.sort((a, b) => {
    const aKnown = /^\d{4}-\d{2}-\d{2}$/.test(a.fact.sourceDate);
    const bKnown = /^\d{4}-\d{2}-\d{2}$/.test(b.fact.sourceDate);
    if (aKnown && !bKnown) return -1;
    if (!aKnown && bKnown) return 1;
    return b.fact.sourceDate.localeCompare(a.fact.sourceDate);
  });

  return (
    <div className="container-eci py-8 sm:py-10">
      <p className="eyebrow text-[var(--pine)]"><T k="trackerEyebrow" /></p>
      <h1 className="page-title mt-2"><T k="trackerTitle" /></h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">
        What companies announced, where they are hiring and where they are opening — every item
        dated and linked to its public source.
      </p>

      <div className="mt-5 flex flex-wrap gap-2" aria-label="Tracked signal types">
        {TRACKED.map((t) => (
          <span key={t.key} className="chip chip-neutral !px-3.5 !py-1.5">
            <span aria-hidden>{t.icon}</span> {t.label}
            <span className="font-extrabold text-[var(--ink)]">
              {items.filter((i) => i.kind.key === t.key).length}
            </span>
          </span>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="card mt-7 border-dashed p-10 text-center">
          <div
            aria-hidden
            className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--mint)] text-2xl"
          >
            🛰️
          </div>
          <p className="mt-4 text-lg font-extrabold tracking-tight text-[var(--ink)]">
            Nothing tracked yet.
          </p>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[var(--muted)]">
            This timeline fills from dated news, hiring and expansion facts in company profiles.
            Add your Gemini + Exa API keys and run{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[var(--ink)] dark:bg-slate-800">
              npm run seed:profiles
            </code>
            . We would rather show an empty tracker than invent company news.
          </p>
          <Link className="btn btn-primary mt-5" href="/build">
            Build a profile live →
          </Link>
        </div>
      ) : (
        <ol className="relative mt-8 space-y-4 before:absolute before:bottom-3 before:left-[27px] before:top-3 before:w-0.5 before:bg-gradient-to-b before:from-teal-600/35 before:via-[var(--line)] before:to-transparent sm:before:left-[31px]">
          {items.map((item, i) => (
            <li key={i} className="relative flex gap-4 sm:gap-5">
              <span
                aria-hidden
                className={`z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl ring-1 sm:h-16 sm:w-16 ${item.kind.disc}`}
              >
                {item.kind.icon}
              </span>
              <article className="card card-hover min-w-0 flex-1 p-5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm">
                  <Link
                    className="font-extrabold tracking-tight text-[var(--ink)] transition hover:text-[var(--pine-dark)]"
                    href={`/companies/${item.company.slug}`}
                  >
                    {item.company.name}
                  </Link>
                  <span className="chip chip-sector">{item.kind.label}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                    <span aria-hidden>🗓</span>
                    {item.fact.sourceDate === "unknown" ? "date unknown" : item.fact.sourceDate}
                  </span>
                </div>
                <p className="mt-2.5 leading-relaxed text-slate-800 dark:text-slate-200">{item.fact.value}</p>
                <blockquote className="mt-2.5 border-l-[3px] border-teal-500/60 bg-[#f4faf8] py-1.5 pl-3 pr-2 text-sm italic leading-relaxed text-slate-600 dark:bg-teal-950/35 dark:text-slate-300">
                  “{item.fact.quote}”
                </blockquote>
                <a
                  className="link-source mt-3 inline-block text-sm"
                  href={item.fact.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Source ↗
                </a>
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
