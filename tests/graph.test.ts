import { describe, expect, it } from "vitest";
import {
  buildGraphData,
  layoutGraph,
  neighbourhood,
  placeLabels,
  truncateLabel,
  visibleGraph,
  type GraphData,
} from "../lib/graph";
import { emptyFacts, type CompanyProfile, type Relationship } from "../lib/types";

function rel(relatedName: string, relationType: Relationship["relationType"], url = "https://example.com/a"): Relationship {
  return {
    relatedName,
    relationType,
    fact: { value: `${relatedName} link`, sourceUrl: url, sourceDate: "2026-01-01", quote: "quoted", confidence: "high" },
  };
}

function profile(slug: string, name: string, relationships: Relationship[], aliases: string[] = []): CompanyProfile {
  return {
    slug, name, amharicName: "", aliases, sector: "Test", facts: emptyFacts(),
    relationships, conflicts: [], sourcesUsed: [], builtAt: null, status: "built", notes: [],
  };
}

/** Dense fixture resembling real seeded data: 12 hubs, ~70 entities, shared owners. */
function denseData(): GraphData {
  const types: Relationship["relationType"][] = ["owner", "parent-group", "subsidiary", "partner"];
  const companies: CompanyProfile[] = [];
  for (let c = 0; c < 12; c++) {
    const rels: Relationship[] = [];
    for (let i = 0; i < 6; i++) {
      rels.push(rel(`Related Organisation ${c}-${i} Holdings`, types[(c + i) % types.length], `https://example.com/${c}/${i}`));
    }
    // Shared entities create cross-company links.
    rels.push(rel("Shared Owner Group", "owner", `https://example.com/shared/${c}`));
    if (c > 0) rels.push(rel(`Company ${c - 1}`, "partner", `https://example.com/peer/${c}`));
    companies.push(profile(`company-${c}`, `Company ${c}`, rels));
  }
  return buildGraphData(companies);
}

describe("buildGraphData", () => {
  it("dedupes identical sourced edges, drops self-loops, resolves aliases to hubs", () => {
    const data = buildGraphData([
      profile("a", "Alpha Co", [
        rel("Beta", "subsidiary"),
        rel("Beta", "subsidiary"), // exact duplicate
        rel("Alpha Co", "owner"), // self-loop
        rel("Gamma Group", "parent-group"),
      ]),
      profile("b", "Beta Company", [], ["Beta"]),
    ]);
    expect(data.edges).toHaveLength(2);
    const beta = data.nodes.find((n) => n.id === "b");
    expect(beta?.kind).toBe("company");
    const gamma = data.nodes.find((n) => n.name === "Gamma Group");
    expect(gamma?.kind).toBe("entity");
    expect(gamma?.mainType).toBe("parent-group");
    expect(data.nodes.find((n) => n.id === "a")?.degree).toBe(2);
  });

  it("colours entities by their most frequent/strongest relationship type", () => {
    const data = buildGraphData([
      profile("a", "Alpha", [rel("Shared Entity", "partner", "https://x/1"), rel("Shared Entity", "owner", "https://x/2")]),
      profile("b", "Beta", [rel("Shared Entity", "partner", "https://x/3")]),
    ]);
    // partner appears twice, owner once -> partner wins on frequency.
    expect(data.nodes.find((n) => n.name === "Shared Entity")?.mainType).toBe("partner");
  });
});

describe("visibleGraph + neighbourhood", () => {
  it("filters by type and focus ego-network", () => {
    const data = denseData();
    const ownersOnly = visibleGraph(data, new Set(["owner"]), null);
    expect(ownersOnly.edges.every((e) => e.type === "owner")).toBe(true);

    const ego = visibleGraph(data, new Set(["owner", "parent-group", "subsidiary", "partner"]), "company-3");
    expect(ego.nodes.some((n) => n.id === "company-3")).toBe(true);
    expect(ego.nodes.some((n) => n.id === "company-9")).toBe(false);
    expect(ego.edges.length).toBeLessThan(data.edges.length);
  });

  it("neighbourhood includes direct connections only", () => {
    const data = denseData();
    const hood = neighbourhood("company-0", data.edges);
    expect(hood.has("company-0")).toBe(true);
    expect([...hood].some((id) => id.includes("related organisation 0"))).toBe(true);
    expect(hood.has("company-5")).toBe(false);
  });
});

describe("layoutGraph", () => {
  it("is deterministic and keeps dense data in bounds with node separation", () => {
    const data = denseData();
    expect(data.nodes.length).toBeGreaterThan(70);
    const a = layoutGraph(data.nodes, data.edges, 1200, 760);
    const b = layoutGraph(data.nodes, data.edges, 1200, 760);
    for (const [id, p] of a) {
      expect(b.get(id)).toEqual(p);
      expect(p.x).toBeGreaterThanOrEqual(20);
      expect(p.x).toBeLessThanOrEqual(1180);
      expect(p.y).toBeGreaterThanOrEqual(20);
      expect(p.y).toBeLessThanOrEqual(740);
    }
    // Nearest-neighbour distances: the old circular layout stacked nodes on
    // top of each other; the force layout must keep real separation.
    const points = [...a.values()];
    const nearest = points.map((p, i) =>
      Math.min(...points.filter((_, j) => j !== i).map((q) => Math.hypot(p.x - q.x, p.y - q.y))),
    );
    const sorted = [...nearest].sort((x, y) => x - y);
    expect(sorted[Math.floor(sorted.length / 2)]).toBeGreaterThan(34); // median
    expect(sorted[0]).toBeGreaterThan(18); // even the closest pair is separated
  });

  it("pins the focus company at the centre in ego view", () => {
    const data = denseData();
    const ego = visibleGraph(data, new Set(["owner", "parent-group", "subsidiary", "partner"]), "company-3");
    const pos = layoutGraph(ego.nodes, ego.edges, 1200, 760, "company-3");
    const centre = pos.get("company-3")!;
    expect(Math.abs(centre.x - 600)).toBeLessThan(90);
    expect(Math.abs(centre.y - 380)).toBeLessThan(70);
  });
});

describe("placeLabels", () => {
  it("places hub labels without overlaps on dense data", () => {
    const data = denseData();
    const pos = layoutGraph(data.nodes, data.edges, 1200, 760);
    const labels = [...placeLabels(data.nodes, pos).values()];
    const hubs = data.nodes.filter((n) => n.kind === "company");
    // Every hub is labelled (forced), and placed label boxes do not overlap
    // except possibly where a forced hub label had no free spot.
    for (const hub of hubs) expect(labels.some((l) => l.id === hub.id)).toBe(true);
    let overlaps = 0;
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        const A = labels[i].box, B = labels[j].box;
        if (A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y) overlaps++;
      }
    }
    expect(overlaps).toBeLessThanOrEqual(2);
    // Not every entity is labelled at once — that was the original mush.
    expect(labels.length).toBeLessThan(data.nodes.length);
  });

  it("truncates long names", () => {
    expect(truncateLabel("Sheikh Mohammed Hussein Al-Amoudi Foundation", 26)).toHaveLength(26);
    expect(truncateLabel("Derba Cement")).toBe("Derba Cement");
  });
});
