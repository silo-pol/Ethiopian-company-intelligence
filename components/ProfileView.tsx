"use client";

import Link from "next/link";
import { FACT_FIELDS, completeness, factCount, type CompanyProfile } from "@/lib/types";
import { FIELD_LABELS_AM, translateSector } from "@/lib/i18n";
import { CompanyLogo } from "@/components/branding/company-logo";
import { FactList } from "./FactList";
import { useLang } from "./LanguageProvider";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

export function ProfileView({ profile, compact = false }: { profile: CompanyProfile; compact?: boolean }) {
  const { lang, tr } = useLang();
  const fields = compact
    ? FACT_FIELDS.filter((f) => ["overview", "ownership", "parentGroup", "headquarters", "sizeSignals"].includes(f.key))
    : FACT_FIELDS;
  const pct = completeness(profile);
  const hq = profile.facts.headquarters[0]?.value;

  return (
    <article>
      {/* ---------- Corporate research report header ---------- */}
      <header className="hero-mesh rise-in rounded-[24px] px-6 py-7 text-[#F4F7FA] shadow-xl shadow-black/15 sm:px-8 sm:py-9">
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-6">
          <div className="flex min-w-0 items-start gap-4">
            <CompanyLogo name={profile.name} slug={profile.slug} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip bg-[#19C6AD]/15 text-[#56D6C2] ring-1 ring-[#19C6AD]/30">
                  {translateSector(profile.sector, lang)}
                </span>
                <span className="chip glass text-[#A8B8C8]">
                  {profile.status === "built" ? "Sourced profile" : profile.status === "partial" ? "Partial" : "Awaiting build"}
                </span>
              </div>
              <h1 className="mt-2.5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {profile.name}
              </h1>
              {profile.amharicName && (
                <p className="mt-1 text-lg text-[#56D6C2]/90">{profile.amharicName}</p>
              )}
              {hq && (
                <p className="mt-2 text-xs text-[#A8B8C8]">
                  HQ: <span className="text-[#F4F7FA]">{hq}</span>
                </p>
              )}
              {profile.aliases.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {profile.aliases.map((a) => (
                    <span key={a} className="chip glass !text-[0.7rem] text-[#A8B8C8]">
                      {a}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <dl className="glass grid grid-cols-3 gap-x-6 gap-y-2 rounded-2xl px-5 py-4 text-sm sm:grid-cols-1 sm:gap-y-2.5">
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                Sourced facts
              </dt>
              <dd className="text-xl font-extrabold tabular-nums leading-tight">{factCount(profile)}</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                Completeness
              </dt>
              <dd className="text-xl font-extrabold tabular-nums leading-tight">{pct}%</dd>
            </div>
            <div>
              <dt className="text-[0.65rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                Last updated
              </dt>
              <dd className="data-label font-semibold leading-tight text-[#F4F7FA]">
                {profile.builtAt ? profile.builtAt.slice(0, 10) : "Not built yet"}
              </dd>
            </div>
          </dl>
        </div>

        <div
          className="relative z-10 mt-6 h-1.5 overflow-hidden rounded-full bg-white/12"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completeness"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#19C6AD] to-[#E7B64F]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </header>

      {profile.notes.map((n, i) => (
        <p
          key={i}
          className="mt-4 flex gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:border-amber-400/30 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <span aria-hidden className="font-bold">i</span>
          <span>{n}</span>
        </p>
      ))}

      {profile.conflicts.length > 0 && (
        <section
          aria-label="Conflicting sources"
          className="mt-5 rounded-2xl border border-amber-400/60 bg-amber-50 p-5 dark:border-amber-400/40 dark:bg-amber-950/45"
        >
          <h2 className="flex items-center gap-2 font-bold text-amber-950 dark:text-amber-100">
            <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-amber-400 text-xs font-extrabold text-[#1F1704]">
              !
            </span>
            Conflicting sources — verify before relying
          </h2>
          {profile.conflicts.map((c) => (
            <p key={c.field} className="mt-2 text-sm leading-relaxed text-amber-950 dark:text-amber-100/90">
              <strong>{FACT_FIELDS.find((f) => f.key === c.field)?.label}:</strong>{" "}
              {c.values.join("  vs  ")} — both values are preserved below with their sources.
            </p>
          ))}
        </section>
      )}

      {/* ---------- Fact sections ---------- */}
      <div className="mt-7 grid items-start gap-5 md:grid-cols-2">
        {fields.map((f) => (
          <section key={f.key} className="card p-5">
            <h2 className="section-label flex items-center justify-between gap-2">
              <span>{lang === "am" ? FIELD_LABELS_AM[f.key] : f.label}</span>
              {profile.facts[f.key].length > 0 && (
                <span className="chip chip-sector data-label !px-2 !py-0.5 !text-[0.68rem]">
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

      {/* ---------- Relationships ---------- */}
      <section className="card mt-5 p-5">
        <h2 className="section-label">{tr("ownersPartners")}</h2>
        {profile.relationships.length === 0 ? (
          <p className="mt-3.5 flex items-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3 text-sm text-[var(--muted)]">
            <span aria-hidden>○</span>
            {tr("notFound")}
          </p>
        ) : (
          <ul className="mt-3.5 space-y-2.5">
            {profile.relationships.map((r, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/45 px-4 py-3 text-sm"
              >
                <strong className="font-bold text-[var(--foreground)]">{r.relatedName}</strong>
                <span className="chip chip-sector">{r.relationType}</span>
                <span className="text-[var(--muted)]">— {r.fact.value}</span>
                <a className="link-source" href={r.fact.sourceUrl} target="_blank" rel="noreferrer">
                  {hostOf(r.fact.sourceUrl)} ↗
                </a>
                <span className="data-label text-[var(--muted)]">({r.fact.sourceDate})</span>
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
                <span aria-hidden className="text-[var(--pine)]">↗</span>
                <a className="link-source break-words" href={s.url} target="_blank" rel="noreferrer">
                  {s.title}
                </a>
                <span className="data-label text-[var(--muted)]">({s.date})</span>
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
            {tr("navGraph")}
          </Link>
        </div>
      )}
    </article>
  );
}
