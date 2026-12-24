"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { completeness, factCount, type CompanyProfile } from "@/lib/types";
import { matchesQuery } from "@/lib/normalize";

export function SearchPortal({ companies }: { companies: CompanyProfile[] }) {
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("All sectors");
  const sectors = useMemo(() => ["All sectors", ...new Set(companies.map((c) => c.sector))], [companies]);

  const results = companies.filter(
    (c) =>
      (sector === "All sectors" || c.sector === sector) &&
      matchesQuery(query, [c.name, c.amharicName, c.sector, ...c.aliases]),
  );

  return (
    <div>
      <div className="rounded-2xl bg-[#0b5d43] px-5 py-8 text-white sm:px-8">
        <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
          Who owns it? What does it do? How big is it?
        </h1>
        <p className="mt-2 max-w-2xl text-emerald-50">
          Proper profiles of Ethiopia’s traditional companies, built from public sources in Amharic
          and English. Every fact links to its source — and gaps say “not found”, never a guess.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a company — e.g. MIDROC, ሚድሮክ, Derba Cement…"
            className="w-full rounded-xl px-4 py-3 text-base text-slate-900 outline-none ring-[#c99a2c] focus:ring-4"
            aria-label="Search companies in English or Amharic"
          />
          <Link
            href="/build"
            className="shrink-0 rounded-xl bg-[#c99a2c] px-5 py-3 text-center font-bold text-[#241a02]"
          >
            ＋ Build new profile
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {sectors.map((s) => (
            <button
              key={s}
              onClick={() => setSector(s)}
              className={
                sector === s
                  ? "rounded-full bg-white px-3 py-1 text-sm font-semibold text-[#0b5d43]"
                  : "rounded-full border border-emerald-200/60 px-3 py-1 text-sm text-emerald-50 hover:bg-white/10"
              }
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-5 text-sm text-slate-500">
        {results.length} of {companies.length} companies
      </p>
      {results.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <p className="font-medium">No profile for “{query}” yet.</p>
          <p className="mt-1 text-sm text-slate-500">Build one live from public sources in about a minute.</p>
          <Link
            href={`/build?name=${encodeURIComponent(query)}`}
            className="mt-4 inline-block rounded-full bg-[#0b5d43] px-5 py-2 font-semibold text-white"
          >
            Build profile for “{query}” →
          </Link>
        </div>
      ) : (
        <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((c) => (
            <li key={c.slug} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <Link href={`/companies/${c.slug}`} className="text-lg font-bold hover:text-[#0b5d43]">
                {c.name}
              </Link>
              {c.amharicName && <div className="text-slate-600">{c.amharicName}</div>}
              <div className="mt-1 text-sm text-slate-500">{c.sector}</div>
              {c.facts.overview[0] ? (
                <p className="mt-2 line-clamp-3 text-sm text-slate-700">{c.facts.overview[0].value}</p>
              ) : (
                <p className="mt-2 text-sm italic text-slate-400">
                  Not built yet — facts will appear here once the pipeline runs with API keys.
                </p>
              )}
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span>{factCount(c)} sourced facts · {completeness(c)}% complete</span>
                <Link className="font-semibold text-[#0b5d43] underline" href={`/report/${c.slug}`}>
                  Supplier check
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
