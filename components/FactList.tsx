import type { Fact } from "@/lib/types";

export function FactItem({ fact }: { fact: Fact }) {
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="font-medium">{fact.value}</div>
      <blockquote className="mt-1 border-l-2 border-emerald-300 pl-2 text-sm italic text-slate-600">
        “{fact.quote}”
      </blockquote>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <a className="font-medium text-[#0b5d43] underline" href={fact.sourceUrl} target="_blank" rel="noreferrer">
          Source ↗
        </a>
        <span>{fact.sourceDate === "unknown" ? "date unknown" : fact.sourceDate}</span>
        <span
          className={
            fact.confidence === "high"
              ? "rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800"
              : fact.confidence === "medium"
                ? "rounded-full bg-amber-100 px-2 py-0.5 text-amber-800"
                : "rounded-full bg-slate-100 px-2 py-0.5 text-slate-600"
          }
        >
          {fact.confidence} confidence
        </span>
      </div>
    </li>
  );
}

export function FactList({ facts }: { facts: Fact[] }) {
  if (facts.length === 0) {
    return <p className="text-sm italic text-slate-400">Not found in public sources.</p>;
  }
  return (
    <ul className="space-y-2">
      {facts.map((f, i) => (
        <FactItem key={i} fact={f} />
      ))}
    </ul>
  );
}
