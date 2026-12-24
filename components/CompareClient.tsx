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
      <h1 className="text-3xl font-bold tracking-tight">Sector comparison</h1>
      <p className="mt-2 text-slate-600">
        Compare 2–4 companies side by side. Every cell is a sourced fact — click through for the
        quote and source. Empty cells are honest gaps.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {sectors.map((s) => (
          <button
            key={s}
            onClick={() => chooseSector(s)}
            className={
              sector === s
                ? "rounded-full bg-[#0b5d43] px-3 py-1 text-sm font-semibold text-white"
                : "rounded-full border border-slate-300 bg-white px-3 py-1 text-sm"
            }
          >
            {s}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {inSector.map((c) => (
          <label key={c.slug} className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1 text-sm">
            <input type="checkbox" checked={selected.includes(c.slug)} onChange={() => toggle(c.slug)} />
            {c.name}
          </label>
        ))}
        <span className="self-center text-xs text-slate-500">max 4</span>
      </div>

      {chosen.length < 2 ? (
        <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">
          Select at least two companies to compare.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-[#e6f4ee]">
                <th className="p-3 font-semibold text-slate-500">Field</th>
                {chosen.map((c) => (
                  <th key={c.slug} className="p-3">
                    <Link className="font-bold text-[#0b5d43] underline" href={`/companies/${c.slug}`}>{c.name}</Link>
                    <div className="text-xs font-normal text-slate-500">
                      {c.amharicName} · {factCount(c)} facts · {completeness(c)}% complete
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_FIELDS.map((f) => (
                <tr key={f.key} className="border-b border-slate-100 align-top">
                  <th className="p-3 font-semibold text-slate-500">{f.label}</th>
                  {chosen.map((c) => (
                    <td key={c.slug} className="p-3">
                      {c.facts[f.key].length === 0 ? (
                        <span className="italic text-slate-400">Not found</span>
                      ) : (
                        <ul className="space-y-2">
                          {c.facts[f.key].slice(0, 3).map((fact, i) => (
                            <li key={i}>
                              {fact.value}{" "}
                              <a className="text-[#0b5d43] underline" href={fact.sourceUrl} target="_blank" rel="noreferrer">
                                ↗
                              </a>{" "}
                              <span className="text-xs text-slate-400">{fact.sourceDate}</span>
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
      )}
    </div>
  );
}
