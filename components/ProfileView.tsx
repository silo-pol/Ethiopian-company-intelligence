import Link from "next/link";
import { FACT_FIELDS, completeness, factCount, type CompanyProfile } from "@/lib/types";
import { FactList } from "./FactList";

export function ProfileView({ profile, compact = false }: { profile: CompanyProfile; compact?: boolean }) {
  const fields = compact
    ? FACT_FIELDS.filter((f) => ["overview", "ownership", "parentGroup", "headquarters", "sizeSignals"].includes(f.key))
    : FACT_FIELDS;
  return (
    <article>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{profile.name}</h1>
          {profile.amharicName && <p className="mt-1 text-lg text-slate-600">{profile.amharicName}</p>}
          <p className="mt-1 text-sm text-slate-500">
            {profile.sector}
            {profile.aliases.length > 0 && <> · Also known as: {profile.aliases.join(", ")}</>}
          </p>
        </div>
        <div className="rounded-xl bg-[#e6f4ee] px-4 py-3 text-sm">
          <div className="font-bold text-[#0b5d43]">{factCount(profile)} sourced facts</div>
          <div className="text-slate-600">{completeness(profile)}% of fields filled</div>
          <div className="text-slate-600">
            {profile.builtAt ? `Built ${profile.builtAt.slice(0, 10)}` : "Not built yet"}
          </div>
        </div>
      </div>

      {profile.notes.map((n, i) => (
        <p key={i} className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{n}</p>
      ))}

      {profile.conflicts.length > 0 && (
        <section className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <h2 className="font-bold text-amber-900">⚠ Sources disagree</h2>
          {profile.conflicts.map((c) => (
            <p key={c.field} className="mt-1 text-sm text-amber-900">
              <strong>{FACT_FIELDS.find((f) => f.key === c.field)?.label}:</strong>{" "}
              {c.values.join("  vs  ")} — both are shown below with their sources.
            </p>
          ))}
        </section>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {fields.map((f) => (
          <section key={f.key}>
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">{f.label}</h2>
            <FactList facts={profile.facts[f.key]} />
          </section>
        ))}
      </div>

      <section className="mt-6">
        <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
          Owners, partners &amp; parent groups
        </h2>
        {profile.relationships.length === 0 ? (
          <p className="text-sm italic text-slate-400">Not found in public sources.</p>
        ) : (
          <ul className="space-y-2">
            {profile.relationships.map((r, i) => (
              <li key={i} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
                <strong>{r.relatedName}</strong>{" "}
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
                  {r.relationType}
                </span>{" "}
                — {r.fact.value}{" "}
                <a className="text-[#0b5d43] underline" href={r.fact.sourceUrl} target="_blank" rel="noreferrer">
                  Source ↗
                </a>{" "}
                <span className="text-slate-500">({r.fact.sourceDate})</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {profile.sourcesUsed.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
            Sources consulted ({profile.sourcesUsed.length})
          </h2>
          <ul className="list-inside list-disc space-y-1 text-sm">
            {profile.sourcesUsed.map((s) => (
              <li key={s.url}>
                <a className="text-[#0b5d43] underline" href={s.url} target="_blank" rel="noreferrer">
                  {s.title}
                </a>{" "}
                <span className="text-slate-500">({s.date})</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!compact && (
        <p className="no-print mt-8 flex flex-wrap gap-3">
          <Link className="rounded-full bg-[#0b5d43] px-4 py-2 font-semibold text-white" href={`/report/${profile.slug}`}>
            One-page supplier check →
          </Link>
          <Link className="rounded-full border border-slate-300 px-4 py-2 font-semibold" href={`/compare?sector=${encodeURIComponent(profile.sector)}`}>
            Compare in sector
          </Link>
          <Link className="rounded-full border border-slate-300 px-4 py-2 font-semibold" href="/graph">
            Ownership map
          </Link>
        </p>
      )}
    </article>
  );
}
