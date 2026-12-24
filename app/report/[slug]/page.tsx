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
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#0b5d43]">
            Supplier / counterparty check
          </p>
          <h1 className="mt-1 text-3xl font-bold">{p.name}</h1>
          <p className="text-slate-600">
            {p.amharicName && <>{p.amharicName} · </>}
            {p.sector}
          </p>
        </div>
        <PrintButton />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div className="rounded-lg bg-[#e6f4ee] p-3">
          <dt className="text-slate-500">Sourced facts</dt>
          <dd className="text-xl font-bold">{factCount(p)}</dd>
        </div>
        <div className="rounded-lg bg-[#e6f4ee] p-3">
          <dt className="text-slate-500">Completeness</dt>
          <dd className="text-xl font-bold">{completeness(p)}%</dd>
        </div>
        <div className="rounded-lg bg-[#e6f4ee] p-3">
          <dt className="text-slate-500">Confidence</dt>
          <dd className="font-bold">
            {byConfidence.high} high · {byConfidence.medium} med · {byConfidence.low} low
          </dd>
        </div>
        <div className="rounded-lg bg-[#e6f4ee] p-3">
          <dt className="text-slate-500">Profile built</dt>
          <dd className="font-bold">{p.builtAt ? p.builtAt.slice(0, 10) : "Not yet"}</dd>
        </div>
      </dl>

      {p.conflicts.length > 0 && (
        <section className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <h2 className="font-bold text-amber-900">⚠ Verify before relying — sources disagree</h2>
          {p.conflicts.map((c) => (
            <p key={c.field} className="mt-1 text-sm text-amber-900">
              <strong>{FACT_FIELDS.find((f) => f.key === c.field)?.label}:</strong> {c.values.join("  vs  ")}
            </p>
          ))}
        </section>
      )}

      <div className="mt-5 space-y-4">
        {FACT_FIELDS.map((f) => (
          <section key={f.key}>
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">{f.label}</h2>
            {p.facts[f.key].length === 0 ? (
              <p className="text-sm italic text-slate-400">Not found in public sources.</p>
            ) : (
              <ul className="mt-1 space-y-1 text-sm">
                {p.facts[f.key].map((fact, i) => (
                  <li key={i}>
                    {fact.value}{" "}
                    <a className="text-[#0b5d43] underline" href={fact.sourceUrl} target="_blank" rel="noreferrer">
                      source
                    </a>{" "}
                    <span className="text-slate-400">
                      ({fact.sourceDate}, {fact.confidence} confidence)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section>
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Owners, partners &amp; parent groups
          </h2>
          {p.relationships.length === 0 ? (
            <p className="text-sm italic text-slate-400">Not found in public sources.</p>
          ) : (
            <ul className="mt-1 space-y-1 text-sm">
              {p.relationships.map((r, i) => (
                <li key={i}>
                  <strong>{r.relatedName}</strong> ({r.relationType}) — {r.fact.value}{" "}
                  <a className="text-[#0b5d43] underline" href={r.fact.sourceUrl} target="_blank" rel="noreferrer">
                    source
                  </a>{" "}
                  <span className="text-slate-400">({r.fact.sourceDate})</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-xl bg-slate-50 p-4 text-sm">
        <h2 className="font-bold">Gaps &amp; limits of this check</h2>
        {gaps.length === 0 ? (
          <p className="mt-1">All profile fields have at least one sourced fact.</p>
        ) : (
          <p className="mt-1">
            Not found in public sources: {gaps.map((g) => g.label).join(", ")}. Treat these as
            questions to ask the company directly — not as negative findings.
          </p>
        )}
        <p className="mt-2 text-slate-500">
          Based on {p.sourcesUsed.length} public sources. This is a starting point for due
          diligence, not a credit decision. Verify critical facts against primary documents.
        </p>
      </section>

      <p className="no-print mt-6">
        <Link className="font-semibold text-[#0b5d43] underline" href={`/companies/${p.slug}`}>
          ← Full profile with quotes
        </Link>
      </p>
    </article>
  );
}
