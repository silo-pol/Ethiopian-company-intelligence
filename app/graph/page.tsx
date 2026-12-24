import Link from "next/link";
import { getAllProfiles } from "@/lib/store";
import { normalizeName } from "@/lib/normalize";

export const dynamic = "force-dynamic";

/**
 * Ownership / partner map derived ONLY from sourced relationship facts.
 * No relationship facts yet -> honest empty state, never an invented graph.
 */
export default function GraphPage() {
  const companies = getAllProfiles();
  const byName = new Map<string, string>();
  for (const c of companies) {
    byName.set(normalizeName(c.name), c.slug);
    for (const a of c.aliases) byName.set(normalizeName(a), c.slug);
  }

  interface Edge { from: string; to: string; label: string; sourceUrl: string; date: string }
  const edges: Edge[] = [];
  const nodeNames = new Map<string, string>(); // id -> display name
  for (const c of companies) nodeNames.set(c.slug, c.name);

  for (const c of companies) {
    for (const r of c.relationships) {
      const targetSlug = byName.get(normalizeName(r.relatedName));
      const targetId = targetSlug ?? `ext:${normalizeName(r.relatedName)}`;
      if (!nodeNames.has(targetId)) nodeNames.set(targetId, r.relatedName);
      edges.push({
        from: c.slug, to: targetId, label: r.relationType,
        sourceUrl: r.fact.sourceUrl, date: r.fact.sourceDate,
      });
    }
  }

  const involved = new Set(edges.flatMap((e) => [e.from, e.to]));
  const nodes = [...involved].map((id) => ({ id, name: nodeNames.get(id) ?? id }));
  const W = 900, H = 560, cx = W / 2, cy = H / 2;
  const pos = new Map(
    nodes.map((n, i) => {
      const angle = (i / Math.max(nodes.length, 1)) * Math.PI * 2;
      const radius = nodes.length <= 2 ? 140 : 210;
      return [n.id, { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius * 0.78 }];
    }),
  );

  return (
    <div>
      <p className="eyebrow text-[var(--pine)]">Relationships</p>
      <h1 className="page-title mt-2">Ownership &amp; partner map</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">
        Which companies belong to the same group or share owners — drawn only from sourced
        relationship facts in the profiles. Every line below links to its source.
      </p>

      {edges.length === 0 ? (
        <div className="card mt-7 overflow-hidden">
          <div className="hero-mesh px-6 py-10 text-center text-white sm:px-10">
            <div className="relative z-10">
              <svg className="mx-auto" width="120" height="72" viewBox="0 0 120 72" fill="none" aria-hidden>
                <circle cx="60" cy="36" r="7" fill="#2dd4bf" />
                <circle cx="18" cy="16" r="5" fill="#f3cf8a" />
                <circle cx="102" cy="14" r="5" fill="#a7f3ea" />
                <circle cx="24" cy="58" r="5" fill="#a7f3ea" />
                <circle cx="98" cy="56" r="5" fill="#f3cf8a" />
                <path d="M23 19l30 13M97 17 67 31M29 54l25-14M93 52 67 40" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 5" />
              </svg>
              <p className="mt-4 text-xl font-extrabold tracking-tight">No relationship facts yet.</p>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-300">
                This map is built from sourced ownership/partner facts, so it stays empty until
                profiles are built. We would rather show an empty map than invent connections.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 px-6 py-5 text-sm text-[var(--muted)]">
            <span>
              Add your Gemini + Exa API keys and run{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[var(--ink)]">
                npm run seed:profiles
              </code>
              , or
            </span>
            <Link className="btn btn-primary !px-5 !py-2" href="/build">
              Build a profile live →
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="card mt-7 overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[var(--line)] bg-[#faf8f2] px-5 py-3.5 text-xs font-medium text-[var(--muted)]">
              <span className="section-label">Legend</span>
              <span className="inline-flex items-center gap-2">
                <span aria-hidden className="h-3.5 w-3.5 rounded-full bg-[#0f766e] ring-2 ring-teal-600/20" />
                Profiled company
              </span>
              <span className="inline-flex items-center gap-2">
                <span aria-hidden className="h-3.5 w-3.5 rounded-full bg-[#d9a441] ring-2 ring-amber-500/20" />
                Related organisation
              </span>
              <span className="inline-flex items-center gap-2">
                <span aria-hidden className="h-0.5 w-7 rounded bg-teal-700/50" />
                Sourced relationship
              </span>
              <span className="ml-auto chip chip-neutral">
                {nodes.length} organisations · {edges.length} relationships
              </span>
            </div>
            <div className="overflow-x-auto bg-[radial-gradient(700px_380px_at_50%_0%,rgb(15_118_110/0.07),transparent_65%)]">
              <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto min-w-[640px]" role="img" aria-label="Company relationship graph">
                {edges.map((e, i) => {
                  const a = pos.get(e.from)!, b = pos.get(e.to)!;
                  return (
                    <g key={i}>
                      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0f766e" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
                      <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 5} textAnchor="middle" fontSize="11" fontWeight="600" fill="#115e59">
                        {e.label}
                      </text>
                    </g>
                  );
                })}
                {nodes.map((n) => {
                  const p = pos.get(n.id)!;
                  const isCompany = !n.id.startsWith("ext:");
                  return (
                    <g key={n.id}>
                      <circle cx={p.x} cy={p.y} r={(isCompany ? 26 : 20) + 7} fill={isCompany ? "#0f766e" : "#d9a441"} fillOpacity="0.14" />
                      <circle cx={p.x} cy={p.y} r={isCompany ? 26 : 20} fill={isCompany ? "#0f766e" : "#d9a441"} stroke="#ffffff" strokeWidth="2.5" />
                      <text x={p.x} y={p.y + (isCompany ? 46 : 40)} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0a1a2f">
                        {n.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
          <h2 className="section-label mt-7">Relationships and their sources</h2>
          <ul className="mt-3 space-y-2.5 text-sm">
            {edges.map((e, i) => (
              <li key={i} className="card flex flex-wrap items-center gap-x-2.5 gap-y-1.5 px-4 py-3">
                <strong className="font-bold text-[var(--ink)]">{nodeNames.get(e.from)}</strong>
                <span className="chip chip-sector">{e.label}</span>
                <span aria-hidden className="text-[var(--muted)]">→</span>
                <strong className="font-bold text-[var(--ink)]">{nodeNames.get(e.to)}</strong>
                <a className="link-source ml-auto" href={e.sourceUrl} target="_blank" rel="noreferrer">
                  Source ↗
                </a>
                <span className="text-xs text-[var(--muted)]">({e.date})</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
