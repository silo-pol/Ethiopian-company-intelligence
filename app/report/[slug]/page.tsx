import { notFound } from "next/navigation";
import Link from "next/link";
import { getProfile } from "@/lib/store";
import { FACT_FIELDS, completeness, factCount } from "@/lib/types";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

/**
 * One-page supplier / counterparty check.
 * What a bank, buyer or investor reads before doing business with a company:
 * facts, gaps, conflicts, confidence and sources — printable.
 */
export default async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProfile(slug);
  if (!p) notFound();

  const allFacts = FACT_FIELDS.flatMap((f) => p.facts[f.key]);
  const byConfidence = {
    high: allFacts.filter((f) => f.confidence === "high").length,
    medium: allFacts.filter((f) => f.confidence === "medium").length,
    low: allFacts.filter((f) => f.confidence === "low").length,
  };
  const gaps = FACT_FIELDS.filter((f) => p.facts[f.key].length === 0);

  return (
    <article className="card overflow-hidden">
      {/* ---------- report header ---------- */}
      <div className="hero-mesh px-6 py-7 text-white sm:px-8">
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="eyebrow text-teal-300">Supplier / counterparty check</p>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {p.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {p.amharicName && <span className="chip glass text-slate-100">{p.amharicName}</span>}
              <span className="chip bg-teal-400/15 text-teal-100 ring-1 ring-teal-300/30">
                {p.sector}
              </span>
            </div>
          </div>
          <PrintButton />
        </div>
      </div>

      <div className="px-6 py-6 sm:px-8">
        <dl className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
          {[
            { label: "Sourced facts", value: String(factCount(p)), big: true },
            { label: "Completeness", value: `${completeness(p)}%`, big: true },
            {
              label: "Confidence",
              value: `${byConfidence.high} high · ${byConfidence.medium} med · ${byConfidence.low} low`,
              big: false,
            },
            { label: "Profile built", value: p.builtAt ? p.builtAt.slice(0, 10) : "Not yet", big: false },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl bg-gradient-to-br from-[#eef6f3] to-[#faf8f2] px-4 py-3.5 ring-1 ring-[var(--line)]"
            >
              <dt className="section-label">{s.label}</dt>
              <dd
                className={
                  s.big
                    ? "mt-1 text-2xl font-extrabold tracking-tight text-[var(--ink)]"
                    : "mt-1.5 font-bold text-[var(--ink)]"
                }
              >
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={completeness(p)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Report completeness"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500"
            style={{ width: `${completeness(p)}%` }}
          />
        </div>

        {p.conflicts.length > 0 && (
          <section
            aria-label="Conflicting sources"
            className="mt-6 rounded-[1.25rem] border border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 p-5"
          >
            <h2 className="flex items-center gap-2 font-extrabold text-amber-950">
              <span
                aria-hidden
                className="grid h-7 w-7 place-items-center rounded-full bg-amber-400/90 text-sm text-amber-950"
              >
                ⚠
              </span>
              Verify before relying — sources disagree
            </h2>
            {p.conflicts.map((c) => (
              <p key={c.field} className="mt-2 text-sm leading-relaxed text-amber-950">
                <strong>{FACT_FIELDS.find((f) => f.key === c.field)?.label}:</strong>{" "}
                {c.values.join("  vs  ")}
              </p>
            ))}
          </section>
        )}

        <div className="mt-7 grid gap-x-8 gap-y-6 md:grid-cols-2">
          {FACT_FIELDS.map((f) => (
            <section key={f.key} className="border-t border-[var(--line)] pt-4">
              <h2 className="section-label">{f.label}</h2>
              {p.facts[f.key].length === 0 ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium italic text-[var(--muted)]">
                  <span aria-hidden className="not-italic">○</span> Not found in public sources.
                </p>
              ) : (
                <ul className="mt-2 space-y-2 text-sm leading-relaxed">
                  {p.facts[f.key].map((fact, i) => (
                    <li key={i} className="text-slate-800">
                      {fact.value}{" "}
                      <a
                        className="link-source whitespace-nowrap"
                        href={fact.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        source ↗
                      </a>{" "}
                      <span className="whitespace-nowrap text-xs text-[var(--muted)]">
                        ({fact.sourceDate}, {fact.confidence} confidence)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <section className="border-t border-[var(--line)] pt-4">
            <h2 className="section-label">Owners, partners &amp; parent groups</h2>
            {p.relationships.length === 0 ? (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium italic text-[var(--muted)]">
                <span aria-hidden className="not-italic">○</span> Not found in public sources.
              </p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm leading-relaxed">
                {p.relationships.map((r, i) => (
                  <li key={i} className="text-slate-800">
                    <strong className="font-bold text-[var(--ink)]">{r.relatedName}</strong>{" "}
                    <span className="chip chip-sector">{r.relationType}</span> — {r.fact.value}{" "}
                    <a
                      className="link-source whitespace-nowrap"
                      href={r.fact.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      source ↗
                    </a>{" "}
                    <span className="whitespace-nowrap text-xs text-[var(--muted)]">
                      ({r.fact.sourceDate})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="mt-7 rounded-[1.25rem] bg-[#0a1a2f] p-5 text-sm leading-relaxed text-slate-200">
          <h2 className="font-extrabold tracking-tight text-white">Gaps &amp; limits of this check</h2>
          {gaps.length === 0 ? (
            <p className="mt-2">All profile fields have at least one sourced fact.</p>
          ) : (
            <p className="mt-2">
              Not found in public sources:{" "}
              <span className="font-semibold text-amber-200">
                {gaps.map((g) => g.label).join(", ")}
              </span>
              . Treat these as questions to ask the company directly — not as negative findings.
            </p>
          )}
          <p className="mt-2.5 text-slate-400">
            Based on {p.sourcesUsed.length} public sources. This is a starting point for due
            diligence, not a credit decision. Verify critical facts against primary documents.
          </p>
        </section>

        <p className="no-print mt-6">
          <Link className="btn btn-ghost" href={`/companies/${p.slug}`}>
            ← Full profile with quotes
          </Link>
        </p>
      </div>
    </article>
  );
}
