import { normalizeName } from "./normalize";
import type { CompanyProfile, Relationship } from "./types";

/**
 * Ownership-map data + layout helpers (pure, unit-tested).
 *
 * The graph is derived ONLY from sourced relationship facts in profiles.
 * Layout is a deterministic force simulation (no dependency, no randomness):
 * profiled companies start on a ring, related entities start clustered
 * around the company that mentions them, then repulsion + springs +
 * collision resolution settle everything. It runs once, synchronously,
 * and stops — no continuous animation.
 */

export type RelationType = Relationship["relationType"];

export interface RelationMeta {
  label: string;
  /** Bright enough to read on the deep-navy canvas. */
  color: string;
  dash?: string;
}

export const RELATION_META: Record<RelationType, RelationMeta> = {
  owner: { label: "Owner", color: "#f0b84a" },
  "parent-group": { label: "Parent group", color: "#38bdf8" },
  subsidiary: { label: "Subsidiary", color: "#2dd4bf" },
  partner: { label: "Partner", color: "#c4b5fd", dash: "5 4" },
  "shared-owner": { label: "Shared owner", color: "#fb7185", dash: "2 4" },
  other: { label: "Related", color: "#94a3b8", dash: "1 5" },
};

export const RELATION_TYPES = Object.keys(RELATION_META) as RelationType[];

/** When an entity has several relationship types, colour it by the strongest. */
const TYPE_PRIORITY: RelationType[] = [
  "owner",
  "parent-group",
  "shared-owner",
  "subsidiary",
  "partner",
  "other",
];

export interface GraphNode {
  id: string;
  name: string;
  kind: "company" | "entity";
  /** Profile slug, for profiled companies (links to /companies/[slug]). */
  slug?: string;
  sector?: string;
  degree: number;
  /** Dominant relationship type (entities only) — drives node colour. */
  mainType?: RelationType;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  type: RelationType;
  sourceUrl: string;
  sourceDate: string;
  quote: string;
  value: string;
  confidence: "high" | "medium" | "low";
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/** Build nodes/edges from profiles. Dedupes identical sourced edges, drops self-loops. */
export function buildGraphData(companies: CompanyProfile[]): GraphData {
  const byName = new Map<string, CompanyProfile>();
  for (const c of companies) {
    byName.set(normalizeName(c.name), c);
    for (const a of c.aliases) if (!byName.has(normalizeName(a))) byName.set(normalizeName(a), c);
  }

  const nodes = new Map<string, GraphNode>();
  const ensureCompany = (c: CompanyProfile) => {
    if (!nodes.has(c.slug)) {
      nodes.set(c.slug, {
        id: c.slug, name: c.name, kind: "company", slug: c.slug, sector: c.sector, degree: 0,
      });
    }
    return nodes.get(c.slug)!;
  };

  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  const typeCounts = new Map<string, Map<RelationType, number>>();

  for (const c of companies) {
    for (const r of c.relationships) {
      const targetCompany = byName.get(normalizeName(r.relatedName));
      const targetId = targetCompany ? targetCompany.slug : `ext:${normalizeName(r.relatedName)}`;
      if (targetId === c.slug) continue; // self-loop tells the reader nothing
      const key = `${c.slug}|${targetId}|${r.relationType}|${r.fact.sourceUrl}`;
      if (seen.has(key)) continue;
      seen.add(key);

      ensureCompany(c);
      if (targetCompany) {
        ensureCompany(targetCompany);
      } else if (!nodes.has(targetId)) {
        nodes.set(targetId, { id: targetId, name: r.relatedName, kind: "entity", degree: 0 });
      }
      edges.push({
        id: key,
        from: c.slug,
        to: targetId,
        type: r.relationType,
        sourceUrl: r.fact.sourceUrl,
        sourceDate: r.fact.sourceDate,
        quote: r.fact.quote,
        value: r.fact.value,
        confidence: r.fact.confidence,
      });
      const counts = typeCounts.get(targetId) ?? new Map<RelationType, number>();
      counts.set(r.relationType, (counts.get(r.relationType) ?? 0) + 1);
      typeCounts.set(targetId, counts);
    }
  }

  for (const e of edges) {
    nodes.get(e.from)!.degree += 1;
    nodes.get(e.to)!.degree += 1;
  }
  for (const node of nodes.values()) {
    if (node.kind !== "entity") continue;
    const counts = typeCounts.get(node.id);
    if (!counts) continue;
    node.mainType = TYPE_PRIORITY.reduce<RelationType | undefined>((best, t) => {
      const n = counts.get(t) ?? 0;
      if (n === 0) return best;
      if (!best || n > (counts.get(best) ?? 0)) return t;
      return best;
    }, undefined);
  }

  const involved = new Set(edges.flatMap((e) => [e.from, e.to]));
  return {
    nodes: [...nodes.values()].filter((n) => involved.has(n.id)),
    edges,
  };
}

/** Edges/nodes visible under relationship-type filters and an optional company focus. */
export function visibleGraph(
  data: GraphData,
  activeTypes: ReadonlySet<RelationType>,
  focusId: string | null,
): GraphData {
  let edges = data.edges.filter((e) => activeTypes.has(e.type));
  if (focusId) {
    // Ego network: the focus company, its direct neighbours, and any
    // relationships among those neighbours (e.g. two subsidiaries of it).
    const neighbours = new Set<string>([focusId]);
    for (const e of edges) {
      if (e.from === focusId) neighbours.add(e.to);
      if (e.to === focusId) neighbours.add(e.from);
    }
    edges = edges.filter((e) => neighbours.has(e.from) && neighbours.has(e.to));
  }
  const involved = new Set(edges.flatMap((e) => [e.from, e.to]));
  if (focusId) involved.add(focusId);
  return { nodes: data.nodes.filter((n) => involved.has(n.id)), edges };
}

/** Ids of a node plus everything directly connected to it (within given edges). */
export function neighbourhood(id: string, edges: GraphEdge[]): Set<string> {
  const set = new Set<string>([id]);
  for (const e of edges) {
    if (e.from === id) set.add(e.to);
    if (e.to === id) set.add(e.from);
  }
  return set;
}

export function truncateLabel(name: string, max = 26): string {
  const clean = name.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

/* ------------------------------------------------------------------ */
/* Deterministic force layout                                          */
/* ------------------------------------------------------------------ */

export interface Point { x: number; y: number }

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295; // 0..1
}

/** Visual radius of a node — hubs are big, entities scale gently with degree. */
export function nodeRadius(node: GraphNode): number {
  if (node.kind === "company") return 17 + Math.min(6, node.degree * 0.35);
  return 6.5 + Math.min(4.5, node.degree * 1.1);
}

/** Minimum centre distance kept between two nodes (room for labels). */
function minDistance(a: GraphNode, b: GraphNode): number {
  if (a.kind === "company" && b.kind === "company") return 118;
  if (a.kind === "company" || b.kind === "company") return 62;
  return 40;
}

export function layoutGraph(
  nodes: GraphNode[],
  edges: GraphEdge[],
  width = 1200,
  height = 760,
  focusId: string | null = null,
): Map<string, Point> {
  const pos = new Map<string, Point>();
  if (nodes.length === 0) return pos;
  const cx = width / 2;
  const cy = height / 2;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const hubs = nodes.filter((n) => n.kind === "company").sort((a, b) => a.name.localeCompare(b.name));
  const entities = nodes.filter((n) => n.kind === "entity");

  // Anchor entity -> first connected hub (edges always start at a company).
  const anchor = new Map<string, string>();
  for (const e of edges) {
    if (byId.get(e.to)?.kind === "entity" && !anchor.has(e.to)) anchor.set(e.to, e.from);
    if (byId.get(e.from)?.kind === "entity" && !anchor.has(e.from)) anchor.set(e.from, e.to);
  }

  // --- initial placement: hubs on a ring, entities clustered around theirs
  const ringRx = width * (hubs.length <= 4 ? 0.26 : 0.36);
  const ringRy = height * (hubs.length <= 4 ? 0.26 : 0.35);
  hubs.forEach((hub, i) => {
    if (focusId === hub.id || hubs.length === 1) {
      pos.set(hub.id, { x: cx, y: cy });
    } else {
      const angle = (i / hubs.length) * Math.PI * 2 - Math.PI / 2;
      pos.set(hub.id, { x: cx + Math.cos(angle) * ringRx, y: cy + Math.sin(angle) * ringRy });
    }
  });
  const perAnchor = new Map<string, number>();
  for (const entity of entities) {
    const anchorId = anchor.get(entity.id);
    const base = (anchorId && pos.get(anchorId)) || { x: cx, y: cy };
    const k = perAnchor.get(anchorId ?? "") ?? 0;
    perAnchor.set(anchorId ?? "", k + 1);
    const angle = k * 2.399963 + hash(entity.id) * 0.9; // golden-angle spiral
    const radius = 78 + (k % 4) * 34 + hash(entity.id + "r") * 22;
    pos.set(entity.id, {
      x: base.x + Math.cos(angle) * radius,
      y: base.y + Math.sin(angle) * radius * 0.85,
    });
  }
  // Focus ego view: neighbours start on a ring around the pinned centre.
  if (focusId && pos.has(focusId)) {
    const neighbours = [...neighbourhood(focusId, edges)].filter((id) => id !== focusId);
    neighbours.forEach((id, i) => {
      const angle = (i / Math.max(neighbours.length, 1)) * Math.PI * 2 - Math.PI / 2;
      const r = Math.min(width, height) * (neighbours.length > 18 ? 0.42 : 0.34);
      pos.set(id, { x: cx + Math.cos(angle) * r * 1.25, y: cy + Math.sin(angle) * r });
    });
  }

  // --- force simulation (fixed iterations, deterministic)
  const vel = new Map(nodes.map((n) => [n.id, { x: 0, y: 0 }]));
  const iterations = nodes.length > 70 ? 420 : 340;
  for (let iter = 0; iter < iterations; iter++) {
    const alpha = 1 - iter / iterations; // cooling
    const force = new Map(nodes.map((n) => [n.id, { x: 0, y: 0 }]));

    // Repulsion between every pair.
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const pa = pos.get(a.id)!, pb = pos.get(b.id)!;
        let dx = pa.x - pb.x, dy = pa.y - pb.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = hash(a.id) - 0.5; dy = hash(b.id) - 0.5; d2 = dx * dx + dy * dy + 1; }
        const d = Math.sqrt(d2);
        const strength = (a.kind === "company" || b.kind === "company" ? 26000 : 11000) / d2;
        const fx = (dx / d) * strength, fy = (dy / d) * strength;
        force.get(a.id)!.x += fx; force.get(a.id)!.y += fy;
        force.get(b.id)!.x -= fx; force.get(b.id)!.y -= fy;
      }
    }
    // Springs along edges.
    for (const e of edges) {
      const a = byId.get(e.from), b = byId.get(e.to);
      const pa = pos.get(e.from), pb = pos.get(e.to);
      if (!a || !b || !pa || !pb) continue;
      const rest = a.kind === "company" && b.kind === "company" ? 230 : 118;
      const dx = pb.x - pa.x, dy = pb.y - pa.y;
      const d = Math.max(Math.hypot(dx, dy), 1);
      const f = ((d - rest) / d) * 0.045;
      force.get(e.from)!.x += dx * f; force.get(e.from)!.y += dy * f;
      force.get(e.to)!.x -= dx * f; force.get(e.to)!.y -= dy * f;
    }
    // Gentle gravity to centre + soft walls.
    for (const n of nodes) {
      const p = pos.get(n.id)!;
      const f = force.get(n.id)!;
      f.x += (cx - p.x) * 0.004;
      f.y += (cy - p.y) * 0.005;
      const margin = 64;
      if (p.x < margin) f.x += (margin - p.x) * 0.06;
      if (p.x > width - margin) f.x -= (p.x - (width - margin)) * 0.06;
      if (p.y < margin) f.y += (margin - p.y) * 0.06;
      if (p.y > height - margin) f.y -= (p.y - (height - margin)) * 0.06;
    }
    // Integrate.
    for (const n of nodes) {
      if (n.id === focusId) continue; // pinned centre in ego view
      const p = pos.get(n.id)!, v = vel.get(n.id)!, f = force.get(n.id)!;
      v.x = (v.x + f.x * (0.25 + alpha)) * 0.82;
      v.y = (v.y + f.y * (0.25 + alpha)) * 0.82;
      const speed = Math.hypot(v.x, v.y);
      const cap = 14 * alpha + 1.5;
      if (speed > cap) { v.x = (v.x / speed) * cap; v.y = (v.y / speed) * cap; }
      p.x += v.x; p.y += v.y;
    }
    // Collision resolution keeps label room around every node.
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const pa = pos.get(a.id)!, pb = pos.get(b.id)!;
        const min = minDistance(a, b);
        let dx = pb.x - pa.x, dy = pb.y - pa.y;
        let d = Math.hypot(dx, dy);
        if (d >= min) continue;
        if (d < 0.01) { dx = hash(a.id + b.id) - 0.5; dy = 0.5; d = Math.hypot(dx, dy); }
        const push = ((min - d) / d) * 0.5;
        if (a.id !== focusId) { pa.x -= dx * push; pa.y -= dy * push; }
        if (b.id !== focusId) { pb.x += dx * push; pb.y += dy * push; }
      }
    }
  }

  // Final fit: scale/translate into the canvas with margin, preserving shape.
  const margin = 56;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pos.values()) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min(
    (width - margin * 2) / Math.max(maxX - minX, 1),
    (height - margin * 2) / Math.max(maxY - minY, 1),
    1.15,
  );
  const offX = cx - ((minX + maxX) / 2) * scale;
  const offY = cy - ((minY + maxY) / 2) * scale;
  for (const p of pos.values()) {
    p.x = p.x * scale + offX;
    p.y = p.y * scale + offY;
  }
  return pos;
}

/* ------------------------------------------------------------------ */
/* Collision-aware label placement                                     */
/* ------------------------------------------------------------------ */

export interface PlacedLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  anchor: "middle" | "start" | "end";
  /** Estimated box, for overlap checks/tests. */
  box: { x: number; y: number; w: number; h: number };
}

function boxesOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
  pad = 3,
): boolean {
  return (
    a.x - pad < b.x + b.w && a.x + a.w + pad > b.x &&
    a.y - pad < b.y + b.h && a.y + a.h + pad > b.y
  );
}

/**
 * Greedy label placement: highest-priority labels first (hubs, then the
 * caller's priority ids, then high-degree entities). Each label tries
 * below / above / right / left of its node and takes the first spot that
 * overlaps neither an already-placed label nor another node. Labels that
 * cannot fit are dropped (they still appear on hover/selection) — except
 * `forceIds`, which are always placed below their node.
 */
export function placeLabels(
  nodes: GraphNode[],
  pos: Map<string, Point>,
  opts: { priorityIds?: ReadonlySet<string>; forceIds?: ReadonlySet<string>; showAll?: boolean } = {},
): Map<string, PlacedLabel> {
  const priority = opts.priorityIds ?? new Set<string>();
  const force = opts.forceIds ?? new Set<string>();
  const candidates = nodes
    .filter(
      (n) =>
        opts.showAll ||
        n.kind === "company" ||
        priority.has(n.id) ||
        force.has(n.id) ||
        n.degree >= 2,
    )
    .sort((a, b) => {
      const rank = (n: GraphNode) =>
        (force.has(n.id) ? 0 : n.kind === "company" ? 1 : priority.has(n.id) ? 2 : 3);
      return rank(a) - rank(b) || b.degree - a.degree || a.name.localeCompare(b.name);
    });

  const placed: PlacedLabel[] = [];
  const result = new Map<string, PlacedLabel>();
  const nodeBoxes = nodes
    .map((n) => {
      const p = pos.get(n.id);
      if (!p) return null;
      const r = nodeRadius(n) + 2;
      return { id: n.id, box: { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 } };
    })
    .filter((x): x is { id: string; box: PlacedLabel["box"] } => x !== null);

  for (const node of candidates) {
    const p = pos.get(node.id);
    if (!p) continue;
    const text = truncateLabel(node.name, node.kind === "company" ? 30 : 26);
    const fontSize = node.kind === "company" ? 14.5 : 12;
    const w = text.length * fontSize * 0.56 + 6;
    const h = fontSize + 5;
    const r = nodeRadius(node);
    const spots: { x: number; y: number; anchor: PlacedLabel["anchor"]; box: PlacedLabel["box"] }[] = [
      { x: p.x, y: p.y + r + 16, anchor: "middle", box: { x: p.x - w / 2, y: p.y + r + 3, w, h } },
      { x: p.x, y: p.y - r - 9, anchor: "middle", box: { x: p.x - w / 2, y: p.y - r - h - 3, w, h } },
      { x: p.x + r + 7, y: p.y + 4, anchor: "start", box: { x: p.x + r + 5, y: p.y - h / 2, w, h } },
      { x: p.x - r - 7, y: p.y + 4, anchor: "end", box: { x: p.x - r - 5 - w, y: p.y - h / 2, w, h } },
    ];
    const fits = (box: PlacedLabel["box"]) =>
      !placed.some((l) => boxesOverlap(box, l.box)) &&
      !nodeBoxes.some((nb) => nb.id !== node.id && boxesOverlap(box, nb.box, 1));
    const chosen = spots.find((s) => fits(s.box)) ?? (force.has(node.id) || node.kind === "company" ? spots[0] : null);
    if (!chosen) continue;
    const label: PlacedLabel = { id: node.id, text, x: chosen.x, y: chosen.y, anchor: chosen.anchor, box: chosen.box };
    placed.push(label);
    result.set(node.id, label);
  }
  return result;
}
