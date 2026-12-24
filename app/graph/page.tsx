import Link from "next/link";
import { getAllProfiles } from "@/lib/store";
import { buildGraphData } from "@/lib/graph";
import { OwnershipGraph } from "@/components/OwnershipGraph";
import { T } from "@/components/LanguageProvider";

export const dynamic = "force-dynamic";

/**
 * Ownership / partner map derived ONLY from sourced relationship facts.
 * No relationship facts yet -> honest empty state, never an invented graph.
 */
export default async function GraphPage() {
  const data = buildGraphData(await getAllProfiles());
  const companies = data.nodes.filter((n) => n.kind === "company").length;
  const entities = data.nodes.length - companies;

  return (
    <div className="container-eci py-8 sm:py-10">
      <p className="eyebrow text-[var(--pine)]"><T k="graphEyebrow" /></p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="page-title"><T k="graphTitle" /></h1>
        {data.edges.length > 0 && (
          <dl className="flex gap-2.5" aria-label="Map statistics">
            {[
              { value: companies, label: "profiled companies" },
              { value: entities, label: "related entities" },
              { value: data.edges.length, label: "sourced relationships" },
            ].map((s) => (
              <div
                key={s.label}
                className="card min-w-[104px] px-4 py-3 text-center"
              >
                <dd className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
                  {s.value}
                </dd>
                <dt className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {s.label}
                </dt>
              </div>
            ))}
          </dl>
        )}
      </div>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">
        Which companies belong to the same group or share owners — drawn only from sourced
        relationship facts in the profiles. Click any node to see its connections and the
        public source behind every line.
      </p>

      {data.edges.length === 0 ? (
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
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[var(--ink)] dark:bg-slate-800">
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
        <OwnershipGraph data={data} />
      )}
    </div>
  );
}
