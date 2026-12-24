import Link from "next/link";
import { getAllProfiles } from "@/lib/store";
import type { FactField } from "@/lib/types";

export const dynamic = "force-dynamic";

const TRACKED: { key: FactField; label: string; icon: string }[] = [
  { key: "news", label: "News", icon: "📰" },
  { key: "hiring", label: "Hiring", icon: "🧑‍💼" },
  { key: "expansion", label: "Expansion", icon: "🏭" },
];

/** Company news / hiring / expansion tracker, from dated sourced facts only. */
export default function TrackerPage() {
  const companies = getAllProfiles();
  const items = companies.flatMap((c) =>
    TRACKED.flatMap((t) =>
      c.facts[t.key].map((fact) => ({ company: c, kind: t, fact })),
    ),
  );
  items.sort((a, b) => (b.fact.sourceDate > a.fact.sourceDate ? 1 : -1));

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">News, hiring &amp; expansion tracker</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        What companies announced, where they are hiring and where they are opening — every item dated
        and linked to its public source.
      </p>

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-lg font-semibold">Nothing tracked yet.</p>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
            This timeline fills from dated news, hiring and expansion facts in company profiles.
            Add your API keys and run <code>npm run seed:profiles</code>, or{" "}
            <Link className="font-semibold text-[#0b5d43] underline" href="/build">build a profile live</Link>.
            We would rather show an empty tracker than invent company news.
          </p>
        </div>
      ) : (
        <ol className="mt-6 space-y-3">
          {items.map((item, i) => (
            <li key={i} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-2xl" aria-hidden>{item.kind.icon}</div>
              <div>
                <div className="flex flex-wrap items-center gap-x-2 text-sm">
                  <Link className="font-bold text-[#0b5d43] hover:underline" href={`/companies/${item.company.slug}`}>
                    {item.company.name}
                  </Link>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
                    {item.kind.label}
                  </span>
                  <span className="text-slate-500">
                    {item.fact.sourceDate === "unknown" ? "date unknown" : item.fact.sourceDate}
                  </span>
                </div>
                <p className="mt-1">{item.fact.value}</p>
                <p className="mt-1 text-sm italic text-slate-500">“{item.fact.quote}”</p>
                <a className="text-sm font-medium text-[#0b5d43] underline" href={item.fact.sourceUrl} target="_blank" rel="noreferrer">
                  Source ↗
                </a>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
