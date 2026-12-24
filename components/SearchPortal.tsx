"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { completeness, factCount, type CompanyProfile } from "@/lib/types";
import { matchesQuery } from "@/lib/normalize";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function SearchPortal({ companies }: { companies: CompanyProfile[] }) {
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("All sectors");
  const sectors = useMemo(() => ["All sectors", ...new Set(companies.map((c) => c.sector))], [companies]);

  const results = companies.filter(
    (c) =>
      (sector === "All sectors" || c.sector === sector) &&
      matchesQuery(query, [c.name, c.amharicName, c.sector, ...c.aliases]),
  );

  const totalFacts = companies.reduce((n, c) => n + factCount(c), 0);
  const sectorCount = new Set(companies.map((c) => c.sector)).size;

  return (
    <div>
      {/* ---------- hero ---------- */}
      <section className="hero-mesh rise-in rounded-[1.75rem] px-5 py-10 text-white shadow-xl shadow-slate-950/20 sm:px-10 sm:py-14">
        <div className="relative z-10">
          <p className="eyebrow text-teal-300">Company intelligence · Ethiopia</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Who owns it? What does it do?{" "}
            <span className="bg-gradient-to-r from-teal-300 to-amber-300 bg-clip-text text-transparent">
              How big is it?
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            Proper profiles of Ethiopia’s traditional companies, built from public sources in
            Amharic and English. Every fact links to its source — and gaps say “not found”,
            never a guess.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search companies in English or Amharic</span>
              <span
                aria-hidden
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                  <path d="m20 20-3.8-3.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a company — e.g. MIDROC, ሚድሮክ, Derba Cement…"
                className="input !rounded-2xl !py-3.5 !pl-11 !text-base shadow-lg shadow-slate-950/25"
                aria-label="Search companies in English or Amharic"
              />
            </label>
            <Link href="/build" className="btn btn-gold shrink-0 !rounded-2xl !px-6 !py-3.5 !text-base">
              <span aria-hidden>＋</span> Build new profile
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter by sector">
            {sectors.map((s) => (
              <button
                key={s}
                onClick={() => setSector(s)}
                aria-pressed={sector === s}
                className={
                  sector === s
                    ? "rounded-full bg-white px-4 py-1.5 text-sm font-bold text-[#0a1a2f] shadow"
                    : "glass rounded-full px-4 py-1.5 text-sm font-medium text-slate-100 transition hover:bg-white/16"
                }
              >
                {s}
              </button>
            ))}
          </div>

          <dl className="mt-9 grid max-w-2xl grid-cols-3 gap-3">
            {[
              { value: String(companies.length), label: "companies profiled" },
              { value: String(sectorCount), label: "sectors covered" },
              {
                value: totalFacts > 0 ? String(totalFacts) : "0 — honestly",
                label: totalFacts > 0 ? "sourced facts" : "sourced facts until profiles are seeded",
              },
            ].map((s) => (
              <div key={s.label} className="glass rounded-2xl px-4 py-3.5">
                <dt className="order-2 mt-0.5 block text-[0.72rem] font-medium leading-snug text-slate-300">
                  {s.label}
                </dt>
                <dd className="text-2xl font-extrabold tracking-tight">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- results ---------- */}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-extrabold tracking-tight text-[var(--ink)]">
          {sector === "All sectors" ? "All companies" : sector}
        </h2>
        <p className="text-sm text-[var(--muted)]" role="status">
          {results.length} of {companies.length} companies
        </p>
      </div>

      {results.length === 0 ? (
        <div className="card mt-4 border-dashed p-10 text-center">
          <div
            aria-hidden
            className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--mint)] text-2xl"
          >
            🔍
          </div>
          <p className="mt-4 text-lg font-bold text-[var(--ink)]">No profile for “{query}” yet.</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[var(--muted)]">
            Build one live from public sources in about a minute — every fact will carry its
            source, and anything missing will say so.
          </p>
          <Link
            href={`/build?name=${encodeURIComponent(query)}`}
            className="btn btn-primary mt-5"
          >
            Build profile for “{query}” →
          </Link>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((c) => {
            const pct = completeness(c);
            return (
              <li key={c.slug} className="card card-hover flex flex-col p-5">
                <div className="flex items-start gap-3.5">
                  <span
                    aria-hidden
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#10263f] to-[#0f766e] text-sm font-extrabold tracking-wide text-white shadow-md shadow-teal-900/20"
                  >
                    {initials(c.name)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/companies/${c.slug}`}
                      className="text-[1.05rem] font-extrabold leading-snug tracking-tight text-[var(--ink)] transition hover:text-[var(--pine-dark)]"
                    >
                      {c.name}
                    </Link>
                    {c.amharicName && (
                      <div className="mt-0.5 text-sm text-[var(--muted)]">{c.amharicName}</div>
                    )}
                  </div>
                </div>

                <div className="mt-3.5">
                  <span className="chip chip-sector">{c.sector}</span>
                </div>

                {c.facts.overview[0] ? (
                  <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-700">
                    {c.facts.overview[0].value}
                  </p>
                ) : (
                  <p className="mt-3 flex-1 rounded-xl bg-[#faf8f2] px-3.5 py-3 text-sm italic leading-relaxed text-[var(--muted)] ring-1 ring-[var(--line)]">
                    Not built yet — facts will appear here once the pipeline runs (Gemini key required; Tavily search is keyless).
                  </p>
                )}

                <div className="mt-4 border-t border-[var(--line)] pt-3.5">
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${c.name} profile completeness`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--muted)]">
                    <span>
                      <strong className="font-bold text-[var(--ink)]">{factCount(c)}</strong> sourced
                      facts · {pct}% complete
                    </span>
                    <Link
                      className="font-bold text-[var(--pine-dark)] underline decoration-teal-600/35 underline-offset-3 transition hover:decoration-teal-700"
                      href={`/report/${c.slug}`}
                    >
                      Supplier check
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
