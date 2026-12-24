"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  RELATION_META,
  RELATION_TYPES,
  layoutGraph,
  neighbourhood,
  nodeRadius,
  placeLabels,
  truncateLabel,
  visibleGraph,
  type GraphData,
  type GraphEdge,
  type GraphNode,
  type RelationType,
} from "@/lib/graph";
import { matchesQuery } from "@/lib/normalize";

const W = 1200;
const H = 760;

interface View { x: number; y: number; k: number }
const FIT: View = { x: 0, y: 0, k: 1 };

function initials(name: string): string {
  const words = name.replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "•";
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

/**
 * Interactive ownership map. Deterministic force layout (settles once,
 * no continuous animation), neighbourhood highlighting, search, focus
 * and relationship-type filters, zoom/pan, a sourced detail panel, and
 * an accessible relationships table underneath.
 */
export function OwnershipGraph({ data }: { data: GraphData }) {
  const companies = useMemo(
    () => data.nodes.filter((n) => n.kind === "company").sort((a, b) => a.name.localeCompare(b.name)),
    [data],
  );
  const presentTypes = useMemo(
    () => RELATION_TYPES.filter((t) => data.edges.some((e) => e.type === t)),
    [data],
  );
  const typeCounts = useMemo(() => {
    const counts = new Map<RelationType, number>();
    for (const e of data.edges) counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
    return counts;
  }, [data]);

  const [activeTypes, setActiveTypes] = useState<ReadonlySet<RelationType>>(
    () => new Set(presentTypes),
  );
  const [focusId, setFocusId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>(FIT);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ pointers: Map<number, { x: number; y: number }>; moved: number; pinchDist: number }>({
    pointers: new Map(),
    moved: 0,
    pinchDist: 0,
  });

  const visible = useMemo(
    () => visibleGraph(data, activeTypes, focusId),
    [data, activeTypes, focusId],
  );
  const pos = useMemo(
    () => layoutGraph(visible.nodes, visible.edges, W, H, focusId),
    [visible, focusId],
  );
  const nodeById = useMemo(() => new Map(data.nodes.map((n) => [n.id, n])), [data]);

  const activeId = hoverId ?? selectedId;
  const highlight = useMemo(
    () => (activeId ? neighbourhood(activeId, visible.edges) : null),
    [activeId, visible],
  );

  const labels = useMemo(() => {
    const priority = new Set<string>();
    if (highlight) for (const id of highlight) priority.add(id);
    const force = new Set<string>();
    if (selectedId) force.add(selectedId);
    if (hoverId) force.add(hoverId);
    return placeLabels(visible.nodes, pos, {
      priorityIds: priority,
      forceIds: force,
      showAll: visible.nodes.length <= 34 || view.k >= 1.7,
    });
  }, [visible, pos, highlight, selectedId, hoverId, view.k]);

  const selected = selectedId ? nodeById.get(selectedId) ?? null : null;
  const selectedEdges = useMemo(
    () =>
      selectedId
        ? visible.edges.filter((e) => e.from === selectedId || e.to === selectedId)
        : [],
    [selectedId, visible],
  );

  const searchResults = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return [];
    return data.nodes
      .filter((n) => matchesQuery(q, [n.name]))
      .sort((a, b) => b.degree - a.degree)
      .slice(0, 8);
  }, [query, data]);

  /* ---------------- view controls ---------------- */
  function zoomBy(factor: number, center = { x: W / 2, y: H / 2 }) {
    setView((v) => {
      const k = Math.min(3.2, Math.max(0.55, v.k * factor));
      const scale = k / v.k;
      return {
        k,
        x: center.x - (center.x - v.x) * scale,
        y: center.y - (center.y - v.y) * scale,
      };
    });
  }
  function centreOn(id: string) {
    const p = pos.get(id);
    if (!p) return;
    setView((v) => {
      const k = Math.max(v.k, 1.55);
      return { k, x: W / 2 - p.x * k, y: H / 2 - p.y * k };
    });
  }
  function resetAll() {
    setSelectedId(null);
    setHoverId(null);
    setQuery("");
    setFocusId(null);
    setActiveTypes(new Set(presentTypes));
    setView(FIT);
  }
  function chooseFocus(id: string | null) {
    setFocusId(id);
    setSelectedId(id);
    setView(FIT);
  }
  function pickSearchResult(node: GraphNode) {
    // If filters/focus hide the node, clear them so it can be shown.
    if (!visible.nodes.some((n) => n.id === node.id)) {
      setActiveTypes(new Set(presentTypes));
      setFocusId(null);
    }
    setSelectedId(node.id);
    setQuery("");
    // Centre after the (possible) re-layout settles.
    requestAnimationFrame(() => centreOn(node.id));
  }

  // Wheel zoom (non-passive so the page doesn't scroll away).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const rect = svg.getBoundingClientRect();
      const center = {
        x: ((ev.clientX - rect.left) / rect.width) * W,
        y: ((ev.clientY - rect.top) / rect.height) * H,
      };
      zoomBy(ev.deltaY < 0 ? 1.14 : 1 / 1.14, center);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  function svgPoint(ev: React.PointerEvent) {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * W,
      y: ((ev.clientY - rect.top) / rect.height) * H,
    };
  }
  function onPointerDown(ev: React.PointerEvent) {
    (ev.target as Element).setPointerCapture?.(ev.pointerId);
    dragRef.current.pointers.set(ev.pointerId, svgPoint(ev));
    dragRef.current.moved = 0;
    if (dragRef.current.pointers.size === 2) {
      const [a, b] = [...dragRef.current.pointers.values()];
      dragRef.current.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }
  function onPointerMove(ev: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag.pointers.has(ev.pointerId)) return;
    const prev = drag.pointers.get(ev.pointerId)!;
    const next = svgPoint(ev);
    drag.pointers.set(ev.pointerId, next);
    if (drag.pointers.size === 2) {
      const [a, b] = [...drag.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (drag.pinchDist > 0) {
        zoomBy(dist / drag.pinchDist, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      }
      drag.pinchDist = dist;
      drag.moved += 10;
      return;
    }
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 3) setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  }
  function onPointerUp(ev: React.PointerEvent) {
    dragRef.current.pointers.delete(ev.pointerId);
    dragRef.current.pinchDist = 0;
  }

  function toggleType(t: RelationType) {
    setActiveTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  }

  const tableEdges = selected ? selectedEdges : visible.edges;
  const topConnected = useMemo(
    () => [...data.nodes].sort((a, b) => b.degree - a.degree).slice(0, 6),
    [data],
  );

  return (
    <div>
      {/* ---------- toolbar ---------- */}
      <div className="card mt-6 p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-[220px] flex-1">
            <label htmlFor="graph-search" className="section-label">
              Find a company or organisation
            </label>
            <input
              id="graph-search"
              className="input mt-1.5 !py-2.5"
              type="search"
              placeholder="e.g. MIDROC, Dangote, Al-Amoudi…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchResults[0]) pickSearchResult(searchResults[0]);
                if (e.key === "Escape") setQuery("");
              }}
              autoComplete="off"
            />
            {searchResults.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-[var(--shadow-lift)] dark:bg-[#0e1d30]">
                {searchResults.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm hover:bg-[#f3f7f5] dark:hover:bg-[#162940]"
                      onClick={() => pickSearchResult(n)}
                    >
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          background:
                            n.kind === "company"
                              ? "#0f766e"
                              : RELATION_META[n.mainType ?? "other"].color,
                        }}
                      />
                      <span className="font-semibold text-[var(--ink)]">{n.name}</span>
                      <span className="ml-auto text-xs text-[var(--muted)]">
                        {n.kind === "company" ? "Profiled company" : "Related"} · {n.degree}{" "}
                        link{n.degree === 1 ? "" : "s"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <label htmlFor="graph-focus" className="section-label">
              Focus
            </label>
            <select
              id="graph-focus"
              className="input mt-1.5 !w-auto !py-2.5"
              value={focusId ?? ""}
              onChange={(e) => chooseFocus(e.target.value || null)}
            >
              <option value="">All companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} only
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="btn btn-ghost !py-2.5" onClick={resetAll}>
            Reset view
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by relationship type">
          <span className="section-label mr-1">Show</span>
          {presentTypes.map((t) => {
            const on = activeTypes.has(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => toggleType(t)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                  on
                    ? "border-transparent bg-[#0a1a2f] text-white shadow-md shadow-slate-900/20 dark:bg-teal-500 dark:text-[#04211e]"
                    : "border-[var(--line)] bg-white text-slate-500 hover:border-teal-600/40 dark:bg-[#13253b] dark:text-slate-300 dark:hover:border-teal-400/50"
                }`}
              >
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: RELATION_META[t].color, opacity: on ? 1 : 0.35 }}
                />
                {RELATION_META[t].label}
                <span className={on ? "text-slate-300" : "text-slate-400"}>{typeCounts.get(t)}</span>
              </button>
            );
          })}
          <span className="ml-auto text-xs font-medium text-[var(--muted)]" aria-live="polite">
            Showing {visible.nodes.length} of {data.nodes.length} organisations ·{" "}
            {visible.edges.length} of {data.edges.length} relationships
          </span>
        </div>
      </div>

      {/* ---------- canvas + detail panel ---------- */}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">
        <div className="relative overflow-hidden rounded-[1.25rem] border border-[#12314d] shadow-[var(--shadow-lift)]">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="block h-[460px] w-full touch-none select-none sm:h-[560px] lg:h-[640px]"
            role="application"
            aria-label="Interactive ownership and partner network. Tab to a node and press Enter to inspect its sourced relationships, or use the relationships table below."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <defs>
              <radialGradient id="graph-bg" cx="50%" cy="38%" r="85%">
                <stop offset="0%" stopColor="#10314f" />
                <stop offset="55%" stopColor="#0a1f38" />
                <stop offset="100%" stopColor="#061527" />
              </radialGradient>
              <radialGradient id="hub-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="hub-fill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#14b8a6" />
                <stop offset="100%" stopColor="#0f766e" />
              </linearGradient>
              <pattern id="graph-dots" width="34" height="34" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="1.5" fill="#ffffff" fillOpacity="0.05" />
              </pattern>
            </defs>
            <rect
              width={W}
              height={H}
              fill="url(#graph-bg)"
              onClick={() => {
                if (dragRef.current.moved < 4) setSelectedId(null);
              }}
            />
            <rect width={W} height={H} fill="url(#graph-dots)" pointerEvents="none" />

            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              {/* edges */}
              {visible.edges.map((e) => {
                const a = pos.get(e.from);
                const b = pos.get(e.to);
                if (!a || !b) return null;
                const meta = RELATION_META[e.type];
                const inHighlight = !highlight || (highlight.has(e.from) && highlight.has(e.to) && (e.from === activeId || e.to === activeId));
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const bend = Math.min(26, Math.hypot(dx, dy) * 0.08);
                const len = Math.max(Math.hypot(dx, dy), 1);
                const cxp = mx + (-dy / len) * bend;
                const cyp = my + (dx / len) * bend;
                return (
                  <g key={e.id} style={{ transition: "opacity 220ms ease" }} opacity={inHighlight ? 1 : 0.08}>
                    <path
                      d={`M ${a.x} ${a.y} Q ${cxp} ${cyp} ${b.x} ${b.y}`}
                      fill="none"
                      stroke={meta.color}
                      strokeWidth={inHighlight && highlight ? 2.6 : 1.6}
                      strokeOpacity={highlight ? 0.95 : 0.55}
                      strokeDasharray={meta.dash}
                      strokeLinecap="round"
                    />
                    {highlight && inHighlight && (
                      <text
                        x={cxp}
                        y={cyp - 6}
                        textAnchor="middle"
                        fontSize="12.5"
                        fontWeight="700"
                        fill={meta.color}
                        className="graph-label-halo"
                      >
                        {meta.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* nodes */}
              {visible.nodes.map((n) => {
                const p = pos.get(n.id);
                if (!p) return null;
                const r = nodeRadius(n);
                const isHub = n.kind === "company";
                const dimmed = highlight !== null && !highlight.has(n.id);
                const isActive = n.id === activeId;
                const fill = isHub ? "url(#hub-fill)" : RELATION_META[n.mainType ?? "other"].color;
                const label = labels.get(n.id);
                return (
                  <g
                    key={n.id}
                    transform={`translate(${p.x} ${p.y})`}
                    opacity={dimmed ? 0.18 : 1}
                    style={{ transition: "opacity 220ms ease", cursor: "pointer", outline: "none" }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${n.name}, ${isHub ? "profiled company" : "related organisation"}, ${n.degree} sourced relationship${n.degree === 1 ? "" : "s"}. Press Enter to inspect.`}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (dragRef.current.moved < 6) setSelectedId(n.id);
                    }}
                    onMouseEnter={() => setHoverId(n.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onFocus={() => setHoverId(n.id)}
                    onBlur={() => setHoverId(null)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        setSelectedId(n.id);
                      }
                      if (ev.key === "Escape") setSelectedId(null);
                    }}
                  >
                    <title>{n.name}</title>
                    {isHub && <circle r={r * 2.5} fill="url(#hub-glow)" pointerEvents="none" />}
                    {isActive && (
                      <circle r={r + 7} fill="none" stroke="#f3cf8a" strokeWidth="2.5" strokeDasharray="4 4" />
                    )}
                    <circle
                      r={r}
                      fill={fill}
                      stroke={isHub ? "#a7f3ea" : "#0a1f38"}
                      strokeWidth={isHub ? 2.5 : 1.6}
                    />
                    {isHub && (
                      <text
                        textAnchor="middle"
                        dy="0.36em"
                        fontSize={r * 0.78}
                        fontWeight="800"
                        fill="#ffffff"
                        pointerEvents="none"
                      >
                        {initials(n.name)}
                      </text>
                    )}
                    {label && (
                      <text
                        x={label.x - p.x}
                        y={label.y - p.y}
                        textAnchor={label.anchor}
                        fontSize={isHub ? 14.5 : 12}
                        fontWeight={isHub ? 800 : 600}
                        fill={isHub ? "#ffffff" : "#dbe7f3"}
                        className="graph-label-halo"
                        pointerEvents="none"
                      >
                        {label.text}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>

            {visible.edges.length === 0 && (
              <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="19" fontWeight="700" fill="#dbe7f3">
                No relationships match these filters — turn a type back on above.
              </text>
            )}
          </svg>

          {/* zoom controls */}
          <div className="absolute right-3 top-3 flex flex-col gap-1.5">
            {[
              { label: "+", aria: "Zoom in", fn: () => zoomBy(1.3) },
              { label: "−", aria: "Zoom out", fn: () => zoomBy(1 / 1.3) },
              { label: "⌂", aria: "Fit whole map", fn: () => setView(FIT) },
            ].map((b) => (
              <button
                key={b.aria}
                type="button"
                aria-label={b.aria}
                onClick={b.fn}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#0a1f38]/85 text-lg font-bold text-white shadow-lg backdrop-blur transition hover:bg-[#12314d]"
              >
                {b.label}
              </button>
            ))}
          </div>
          <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#061527]/80 px-3.5 py-1.5 text-xs font-medium text-slate-300 backdrop-blur">
            Drag to pan · scroll or pinch to zoom · click a node to inspect it
          </p>
          <div className="absolute bottom-3 right-3 hidden flex-wrap justify-end gap-x-4 gap-y-1 rounded-2xl bg-[#061527]/80 px-4 py-2.5 text-xs font-semibold text-slate-200 backdrop-blur sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-3 w-3 rounded-full bg-[#14b8a6] ring-2 ring-teal-200/50" />
              Profiled company
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#f0b84a]" />
              Related entity, coloured by relationship
            </span>
          </div>
        </div>

        {/* ---------- detail panel ---------- */}
        <aside className="card overflow-hidden" aria-live="polite">
          {selected ? (
            <div>
              <div className="hero-mesh px-5 py-5 text-white">
                <div className="relative z-10">
                  <p className="eyebrow text-teal-200">
                    {selected.kind === "company"
                      ? `Profiled company${selected.sector ? ` · ${selected.sector}` : ""}`
                      : `Related organisation${selected.mainType ? ` · ${RELATION_META[selected.mainType].label}` : ""}`}
                  </p>
                  <h2 className="mt-1.5 text-xl font-extrabold leading-snug tracking-tight">
                    {selected.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    {selectedEdges.length} sourced relationship{selectedEdges.length === 1 ? "" : "s"} shown
                  </p>
                  {selected.kind === "company" && selected.slug && (
                    <Link
                      href={`/companies/${selected.slug}`}
                      className="btn btn-gold mt-3.5 !px-4 !py-2 text-sm"
                    >
                      Open full profile →
                    </Link>
                  )}
                </div>
              </div>
              <ul className="max-h-[480px] divide-y divide-[var(--line)] overflow-y-auto">
                {selectedEdges.map((e) => (
                  <RelationshipRow key={e.id} edge={e} selectedId={selected.id} nodeById={nodeById} onPick={setSelectedId} />
                ))}
                {selectedEdges.length === 0 && (
                  <li className="px-5 py-4 text-sm italic text-[var(--muted)]">
                    No relationships of the selected types — turn a filter back on above.
                  </li>
                )}
              </ul>
              <div className="border-t border-[var(--line)] px-5 py-3.5">
                <button type="button" className="btn btn-ghost w-full !py-2" onClick={() => setSelectedId(null)}>
                  Clear selection
                </button>
              </div>
            </div>
          ) : (
            <div className="px-5 py-5">
              <p className="eyebrow text-[var(--pine)]">Explore the map</p>
              <h2 className="mt-1.5 text-lg font-extrabold tracking-tight text-[var(--ink)]">
                Who is connected to whom?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                Big teal nodes are the profiled companies. Smaller nodes are owners, parent
                groups, subsidiaries and partners named in sourced facts — coloured by
                relationship type. Click any node to see its connections and the source behind
                every line.
              </p>
              <h3 className="section-label mt-5">Most connected</h3>
              <ul className="mt-2.5 space-y-1.5">
                {topConnected.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(n.id);
                        centreOn(n.id);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--line)] bg-white px-3.5 py-2.5 text-left text-sm transition hover:border-teal-600/40 hover:bg-[#f3f7f5] dark:bg-[#13253b] dark:hover:border-teal-400/50 dark:hover:bg-[#18304c]"
                    >
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          background:
                            n.kind === "company"
                              ? "#0f766e"
                              : RELATION_META[n.mainType ?? "other"].color,
                        }}
                      />
                      <span className="min-w-0 flex-1 truncate font-semibold text-[var(--ink)]">
                        {n.name}
                      </span>
                      <span className="chip chip-neutral shrink-0">{n.degree} links</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* ---------- accessible table ---------- */}
      <h2 className="section-label mt-8">
        {selected ? `Relationships of ${truncateLabel(selected.name, 48)}` : "All relationships"} and their sources
      </h2>
      <div className="card mt-3 overflow-hidden">
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">
              Every relationship shown on the map, with the public source behind it.
            </caption>
            <thead className="sticky top-0 bg-[#faf8f2] dark:bg-[#112438]">
              <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wider text-[var(--muted)]">
                <th scope="col" className="px-4 py-3 font-bold">Company</th>
                <th scope="col" className="px-4 py-3 font-bold">Relationship</th>
                <th scope="col" className="px-4 py-3 font-bold">Related organisation</th>
                <th scope="col" className="px-4 py-3 font-bold">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {tableEdges.map((e) => (
                <tr key={e.id} className="transition hover:bg-[#f7faf8] dark:hover:bg-[#13253b]">
                  <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                    {nodeById.get(e.from)?.name ?? e.from}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="chip text-[#0a1a2f] dark:text-slate-100"
                      style={{
                        background: `${RELATION_META[e.type].color}26`,
                        borderColor: `${RELATION_META[e.type].color}66`,
                      }}
                    >
                      <span
                        aria-hidden
                        className="h-2 w-2 rounded-full"
                        style={{ background: RELATION_META[e.type].color }}
                      />
                      {RELATION_META[e.type].label}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                    {nodeById.get(e.to)?.name ?? e.to}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <a className="link-source" href={e.sourceUrl} target="_blank" rel="noreferrer">
                      {hostOf(e.sourceUrl)} ↗
                    </a>{" "}
                    <span className="text-xs text-[var(--muted)]">({e.sourceDate})</span>
                  </td>
                </tr>
              ))}
              {tableEdges.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center italic text-[var(--muted)]">
                    No relationships match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function RelationshipRow({
  edge,
  selectedId,
  nodeById,
  onPick,
}: {
  edge: GraphEdge;
  selectedId: string;
  nodeById: Map<string, GraphNode>;
  onPick: (id: string) => void;
}) {
  const otherId = edge.from === selectedId ? edge.to : edge.from;
  const other = nodeById.get(otherId);
  const meta = RELATION_META[edge.type];
  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="chip text-[#0a1a2f] dark:text-slate-100"
          style={{ background: `${meta.color}26`, borderColor: `${meta.color}66` }}
        >
          <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
          {meta.label}
        </span>
        <button
          type="button"
          onClick={() => onPick(otherId)}
          className="text-left font-bold text-[var(--ink)] underline decoration-teal-600/30 underline-offset-4 hover:decoration-teal-600"
        >
          {other?.name ?? otherId}
        </button>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{edge.value}</p>
      {edge.quote && (
        <blockquote className="mt-2 border-l-[3px] border-teal-600/40 bg-[#f3f7f5] px-3 py-2 text-[13px] italic leading-relaxed text-slate-600 dark:bg-teal-950/35 dark:text-slate-300">
          “{truncateLabel(edge.quote, 220)}”
        </blockquote>
      )}
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)]">
        <a className="link-source" href={edge.sourceUrl} target="_blank" rel="noreferrer">
          {hostOf(edge.sourceUrl)} ↗
        </a>
        <span>· {edge.sourceDate}</span>
        <span>· {edge.confidence} confidence</span>
      </p>
    </li>
  );
}
