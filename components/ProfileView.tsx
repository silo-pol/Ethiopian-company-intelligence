"use client";

import Link from "next/link";
import { FACT_FIELDS, completeness, factCount, type CompanyProfile } from "@/lib/types";
import { FIELD_LABELS_AM, translateSector } from "@/lib/i18n";
import { FactList } from "./FactList";
import { useLang } from "./LanguageProvider";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function ProfileView({ profile, compact = false }: { profile: CompanyProfile; compact?: boolean }) {
  const { lang, tr } = useLang();
  const fields = compact
    ? FACT_FIELDS.filter((f) => ["overview", "ownership", "parentGroup", "headquarters", "sizeSignals"].includes(f.key))
    : FACT_FIELDS;
  const pct = completeness(profile);

  return (
    <article>
      {/* ---------- header card ---------- */}
      <header className="hero-mesh rise-in rounded-[1.75rem] px-5 py-7 text-white shadow-xl shadow-slate-950/20 sm:px-8 sm:py-9">
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-5">
          <div className="flex min-w-0 items-start gap-4">
            <span
              aria-hidden
              className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-lg font-extrabold tracking-wide ring-1 ring-white/25 backdrop-blur"
            >
              {initials(profile.name)}
            </span>
            <div className="min-w-0">
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {profile.name}
              </h1>
              {profile.amharicName && (
                <p className="mt-1 text-lg text-teal-100">{profile.amharicName}</p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="chip bg-teal-400/15 text-teal-100 ring-1 ring-teal-300/30">
                  {translateSector(profile.sector, lang)}
                </span>
                {profile.aliases.map((a) => (
                  <span key={a} className="chip glass text-slate-200">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <dl className="glass grid grid-cols-3 gap-x-6 gap-y-1 rounded-2xl px-5 py-4 text-sm sm:grid-cols-1 sm:gap-y-2.5">
            <div>
              <dt className="text-[0.68rem] font-semibold uppercase tracking-widest text-slate-300">
                Sourced facts
              </dt>
              <dd className="text-xl font-extrabold leading-tight">{factCount(profile)}</dd>
            </div>
            <div>
              <dt className="text-[0.68rem] font-semibold uppercase tracking-widest text-slate-300">
                Fields filled
              </dt>
              <dd className="text-xl font-extrabold leading-tight">{pct}%</dd>
            </div>
            <div>
              <dt className="text-[0.68rem] font-semibold uppercase tracking-widest text-slate-300">
                Profile built
              </dt>
              <dd className="font-bold leading-tight">
                {profile.builtAt ? profile.builtAt.slice(0, 10) : "Not built yet"}
              </dd>
            </div>
          </dl>
        </div>
        <div
          className="relative z-10 mt-6 h-1.5 overflow-hidden rounded-full bg-white/15"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completeness"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-300 to-amber-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </header>

      {profile.notes.map((n, i) => (
        <p
          key={i}
          className="mt-4 flex gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/50 dark:text-amber-100"
        >
          <span aria-hidden>ℹ️</span>
          <span>{n}</span>
        </p>
      ))}

      {profile.conflicts.length > 0 && (
        <section
          aria-label="Conflicting sources"
          className="mt-5 rounded-[1.25rem] border border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 p-5 shadow-[var(--shadow-card)] dark:border-amber-500/40 dark:from-amber-950/50 dark:to-orange-950/40"
        >
          <h2 className="flex items-center gap-2 font-extrabold text-amber-950 dark:text-amber-100">
            <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-amber-400/90 text-sm text-amber-950">
              ⚠
            </span>
            Sources disagree — verify before relying
          </h2>
          {profile.conflicts.map((c) => (
            <p key={c.field} className="mt-2 text-sm leading-relaxed text-amber-950 dark:text-amber-100/90">
              <strong>{FACT_FIELDS.find((f) => f.key === c.field)?.label}:</strong>{" "}
              {c.values.join("  vs  ")} — both are shown below with their sources.
            </p>
          ))}
        </section>
      )}

      {/* ---------- fact fields ---------- */}
      <div className="mt-7 grid items-start gap-5 md:grid-cols-2">
        {fields.map((f) => (
          <section key={f.key} className="card p-5">
            <h2 className="section-label flex items-center justify-between gap-2">
              <span>{lang === "am" ? FIELD_LABELS_AM[f.key] : f.label}</span>
              {profile.facts[f.key].length > 0 && (
                <span className="chip chip-sector !px-2 !py-0.5 !text-[0.68rem]">
                  {profile.facts[f.key].length} sourced
                </span>
              )}
            </h2>
            <div className="mt-3.5">
              <FactList facts={profile.facts[f.key]} />
            </div>
          </section>
        ))}
      </div>

      {/* ---------- relationships ---------- */}
      <section className="card mt-5 p-5">
        <h2 className="section-label">{tr("ownersPartners")}</h2>
        {profile.relationships.length === 0 ? (
          <p className="mt-3.5 flex items-center gap-2 rounded-2xl border border-dashed border-[var(--line)] bg-[#faf8f2] px-4 py-3.5 text-sm italic text-[var(--muted)] dark:bg-[#13253b]">
            <span aria-hidden className="not-italic">○</span>
            {tr("notFound")}
          </p>
        ) : (
          <ul className="mt-3.5 space-y-2.5">
            {profile.relationships.map((r, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-2xl border border-[var(--line)] bg-white px-4 py-3 text-sm shadow-[var(--shadow-card)] dark:bg-[#13253b]"
              >
                <strong className="font-bold text-[var(--ink)]">{r.relatedName}</strong>
                <span className="chip chip-sector">{r.relationType}</span>
                <span className="text-slate-700 dark:text-slate-300">— {r.fact.value}</span>
                <a className="link-source" href={r.fact.sourceUrl} target="_blank" rel="noreferrer">
                  Source ↗
                </a>
                <span className="text-xs text-[var(--muted)]">({r.fact.sourceDate})</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {profile.sourcesUsed.length > 0 && (
        <section className="card mt-5 p-5">
          <h2 className="section-label">Sources consulted ({profile.sourcesUsed.length})</h2>
          <ul className="mt-3.5 space-y-2 text-sm">
            {profile.sourcesUsed.map((s) => (
              <li key={s.url} className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span aria-hidden className="text-teal-700 dark:text-teal-300">↗</span>
                <a className="link-source break-words" href={s.url} target="_blank" rel="noreferrer">
                  {s.title}
                </a>
                <span className="text-xs text-[var(--muted)]">({s.date})</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!compact && (
        <div className="no-print mt-8 flex flex-wrap gap-3">
          <Link className="btn btn-primary" href={`/report/${profile.slug}`}>
            One-page supplier check →
          </Link>
          <Link
            className="btn btn-ghost"
            href={`/compare?sector=${encodeURIComponent(profile.sector)}`}
          >
            Compare in sector
          </Link>
          <Link className="btn btn-ghost" href="/graph">
            Ownership map
          </Link>
        </div>
      )}
    </article>
  );
}
