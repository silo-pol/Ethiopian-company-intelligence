"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FACT_FIELDS, completeness, factCount, type CompanyProfile } from "@/lib/types";

const COMPARE_FIELDS = FACT_FIELDS.filter((f) =>
  ["overview", "founded", "headquarters", "ownership", "parentGroup", "locations", "sizeSignals", "products"].includes(f.key),
);

export function CompareClient({
  companies,
  initialSector,
}: {
  companies: CompanyProfile[];
  initialSector?: string;
}) {
  const sectors = useMemo(() => [...new Set(companies.map((c) => c.sector))], [companies]);
  const [sector, setSector] = useState(
    initialSector && sectors.includes(initialSector) ? initialSector : sectors[0],
  );
  const inSector = companies.filter((c) => c.sector === sector);
  const [selected, setSelected] = useState<string[]>(() =>
    companies.filter((c) => c.sector === (initialSector ?? sectors[0])).slice(0, 4).map((c) => c.slug),
  );

  function chooseSector(s: string) {
    setSector(s);
    setSelected(companies.filter((c) => c.sector === s).slice(0, 4).map((c) => c.slug));
  }

  function toggle(slug: string) {
    setSelected((sel) =>
      sel.includes(slug) ? sel.filter((x) => x !== slug) : sel.length >= 4 ? sel : [...sel, slug],
    );
  }

  const chosen = companies.filter((c) => selected.includes(c.slug));

  return (
    <div>
      <p className="eyebrow text-[var(--pine)]">Side by side</p>
      <h1 className="page-title mt-2">Sector comparison</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">
        Compare 2–4 companies side by side. Every cell is a sourced fact — click through for the
        quote and source. Empty cells are honest gaps.
      </p>

      <div className="card mt-6 p-5">
        <h2 className="section-label">Sector</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choose sector">
          {sectors.map((s) => (
            <button
              key={s}
              onClick={() => chooseSector(s)}
              aria-pressed={sector === s}
              className={
                sector === s
                  ? "rounded-full bg-[#0a1a2f] px-4 py-2 text-sm font-bold text-white shadow-md shadow-slate-900/20"
                  : "rounded-full border border-[var(--line)] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-600/40 hover:text-[var(--pine-dark)]"
              }
            >
              {s}
            </button>
          ))}
        </div>

        <h2 className="section-label mt-6">
          Companies <span className="normal-case tracking-normal">(pick 2–4)</span>
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {inSector.map((c) => {
            const active = selected.includes(c.slug);
            return (
              <label
                key={c.slug}
                className={
                  active
                    ? "flex cursor-pointer items-center gap-2 rounded-full border border-teal-600/50 bg-[var(--mint)] px-4 py-2 text-sm font-semibold text-[var(--pine-dark)] shadow-sm transition"
                    : "flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-teal-600/40"
                }
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-teal-700"
                  checked={active}
                  onChange={() => toggle(c.slug)}
                />
                {c.name}
              </label>
            );
          })}
        </div>
      </div>

      {chosen.length < 2 ? (
        <div className="card mt-6 border-dashed p-10 text-center">
          <div aria-hidden className="text-3xl">⚖️</div>
          <p className="mt-3 font-bold text-[var(--ink)]">Select at least two companies to compare.</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Tick another company above and the comparison table will appear here.
          </p>
        </div>
      ) : (
        <div className="card mt-6 overflow-hidden">
          <div className="max-h-[75vh] overflow-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 top-0 z-20 border-b border-[var(--line)] bg-[#eef3f1] p-4 align-bottom"
                  >
                    <span className="section-label">Field</span>
                  </th>
                  {chosen.map((c) => (
                    <th
                      key={c.slug}
                      scope="col"
                      className="sticky top-0 z-10 min-w-[190px] border-b border-[var(--line)] bg-[#eef3f1] p-4 align-bottom"
                    >
                      <Link
                        className="text-[0.98rem] font-extrabold tracking-tight text-[var(--ink)] transition hover:text-[var(--pine-dark)]"
                        href={`/companies/${c.slug}`}
                      >
                        {c.name}
                      </Link>
                      <div className="mt-1 text-xs font-normal leading-relaxed text-[var(--muted)]">
                        {c.amharicName && <span className="block">{c.amharicName}</span>}
                        {factCount(c)} facts · {completeness(c)}% complete
                      </div>
                      <div
                        className="mt-2 h-1 overflow-hidden rounded-full bg-slate-200/80"
                        aria-hidden
                      >
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500"
                          style={{ width: `${completeness(c)}%` }}
                        />
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE_FIELDS.map((f, rowIdx) => (
                  <tr
                    key={f.key}
                    className={rowIdx % 2 === 1 ? "bg-[#fbfaf6] align-top" : "bg-white align-top"}
                  >
                    <th
                      scope="row"
                      className={`sticky left-0 z-10 border-b border-[var(--line)] p-4 font-bold text-[var(--ink)] ${
                        rowIdx % 2 === 1 ? "bg-[#f4f1e8]" : "bg-[#faf8f2]"
                      }`}
                    >
                      {f.label}
                    </th>
                    {chosen.map((c) => (
                      <td key={c.slug} className="border-b border-[var(--line)] p-4 leading-relaxed">
                        {c.facts[f.key].length === 0 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium italic text-[var(--muted)]">
                            <span aria-hidden className="not-italic">○</span> Not found
                          </span>
                        ) : (
                          <ul className="space-y-2.5">
                            {c.facts[f.key].slice(0, 3).map((fact, i) => (
                              <li key={i}>
                                <span className="text-slate-800">{fact.value}</span>{" "}
                                <a
                                  className="link-source whitespace-nowrap"
                                  href={fact.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label={`Source for ${f.label} of ${c.name}`}
                                >
                                  Source ↗
                                </a>{" "}
                                <span className="whitespace-nowrap text-xs text-[var(--muted)]">
                                  {fact.sourceDate === "unknown" ? "date unknown" : fact.sourceDate}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
