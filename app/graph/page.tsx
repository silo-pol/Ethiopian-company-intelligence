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
      <h1 className="text-3xl font-bold tracking-tight">Ownership &amp; partner map</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Which companies belong to the same group or share owners — drawn only from sourced
        relationship facts in the profiles. Every line below links to its source.
      </p>

      {edges.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-lg font-semibold">No relationship facts yet.</p>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
            This map is built from sourced ownership/partner facts, so it stays empty until profiles
            are built. Add your API keys and run <code>npm run seed:profiles</code>, or{" "}
            <Link className="font-semibold text-[#0b5d43] underline" href="/build">build a profile live</Link>{" "}
            — relationships found in public sources will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[640px]" role="img" aria-label="Company relationship graph">
              {edges.map((e, i) => {
                const a = pos.get(e.from)!, b = pos.get(e.to)!;
                return (
                  <g key={i}>
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0b5d43" strokeOpacity="0.45" strokeWidth="2" />
                    <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4} textAnchor="middle" fontSize="11" fill="#0b5d43">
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
                    <circle cx={p.x} cy={p.y} r={isCompany ? 26 : 20} fill={isCompany ? "#0b5d43" : "#c99a2c"} />
                    <text x={p.x} y={p.y + (isCompany ? 42 : 36)} textAnchor="middle" fontSize="13" fontWeight="600" fill="#14201b">
                      {n.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {edges.map((e, i) => (
              <li key={i} className="rounded-lg border border-slate-200 bg-white px-4 py-2">
                <strong>{nodeNames.get(e.from)}</strong> — {e.label} → <strong>{nodeNames.get(e.to)}</strong>{" "}
                <a className="text-[#0b5d43] underline" href={e.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a>{" "}
                <span className="text-slate-500">({e.date})</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
