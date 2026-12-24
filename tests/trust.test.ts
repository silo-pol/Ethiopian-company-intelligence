import { describe, expect, it } from "vitest";
import {
  classifySourceCategory,
  computeTrustScorecard,
  csvEscape,
  profileToCsv,
  summarizeValidation,
} from "../lib/trust";
import { emptyFacts, type CompanyProfile } from "../lib/types";

function sampleProfile(): CompanyProfile {
  const facts = emptyFacts();
  facts.overview = [
    {
      value: "Major cement manufacturer in Ethiopia",
      sourceUrl: "https://derbacement.com/about",
      sourceDate: "2026-10-01",
      quote: "Derba Cement operates a modern cement plant in Ethiopia.",
      confidence: "high",
    },
    {
      value: "Part of MIDROC investment group",
      sourceUrl: "https://addisfortune.news/derba-expansion",
      sourceDate: "2024-01-15",
      quote: "Derba Cement, owned by MIDROC, announced expansion.",
      confidence: "high",
    },
  ];
  facts.founded = [
    {
      value: "2006",
      sourceUrl: "https://en.wikipedia.org/wiki/Derba_Cement",
      sourceDate: "unknown",
      quote: "Derba Cement was founded in 2006.",
      confidence: "high",
    },
  ];
  return {
    slug: "derba-cement",
    name: "Derba Cement",
    amharicName: "ደርባ ሲሚንቶ",
    aliases: ["Derba MIDROC Cement"],
    sector: "Cement & construction materials",
    facts,
    relationships: [],
    conflicts: [],
    sourcesUsed: [
      { url: "https://derbacement.com/about", title: "Derba", date: "2026-10-01" },
      { url: "https://addisfortune.news/derba-expansion", title: "Fortune", date: "2024-01-15" },
      { url: "https://en.wikipedia.org/wiki/Derba_Cement", title: "Wikipedia", date: "unknown" },
      { url: "https://motri.gov.et/registry", title: "MOTRI", date: "2026-06-01" },
    ],
    builtAt: "2026-12-24T00:00:00.000Z",
    status: "built",
    notes: [],
  };
}

describe("classifySourceCategory", () => {
  it("distinguishes official, government, news, reference, and other", () => {
    expect(classifySourceCategory("https://derbacement.com/about", "Derba Cement")).toBe("official");
    expect(classifySourceCategory("https://www.motri.gov.et/info", "Derba Cement")).toBe("government");
    expect(classifySourceCategory("https://addisfortune.news/article", "Derba Cement")).toBe("news");
    expect(classifySourceCategory("https://en.wikipedia.org/wiki/Derba", "Derba Cement")).toBe("reference");
    expect(classifySourceCategory("https://random-blog.example/post", "Derba Cement")).toBe("other");
  });
});

describe("computeTrustScorecard", () => {
  it("computes corroboration, freshness, categories, and tier deterministically", () => {
    const sc = computeTrustScorecard(sampleProfile(), new Date("2026-12-24T00:00:00Z"));
    expect(sc.totalFacts).toBe(3);
    expect(sc.uniqueDomains).toBe(4);
    expect(sc.freshness).toEqual({ recent12m: 1, older: 1, unknown: 1 });
    expect(sc.corroboration.multiSourceFields).toBe(1);
    expect(sc.corroboration.singleSourceFields).toBe(1);
    expect(sc.corroboration.gapFields).toBe(10);
    expect(sc.byConfidence).toEqual({ high: 3, medium: 0, low: 0 });
    expect(sc.tier).toBe("limited");
  });

  it("reports moderate tier once at least 4 facts across 2+ domains exist", () => {
    const p = sampleProfile();
    p.facts.headquarters = [
      {
        value: "Addis Ababa",
        sourceUrl: "https://motri.gov.et/registry",
        sourceDate: "2026-06-01",
        quote: "Headquartered in Addis Ababa, Ethiopia.",
        confidence: "high",
      },
    ];
    const sc = computeTrustScorecard(p, new Date("2026-12-24T00:00:00Z"));
    expect(sc.totalFacts).toBe(4);
    expect(sc.tier).toBe("moderate");
  });

  it("reports unbuilt tier when no facts exist", () => {
    const p: CompanyProfile = {
      ...sampleProfile(),
      facts: emptyFacts(),
      relationships: [],
      sourcesUsed: [],
      status: "seed",
    };
    const sc = computeTrustScorecard(p);
    expect(sc.tier).toBe("unbuilt");
    expect(sc.totalFacts).toBe(0);
  });
});

describe("summarizeValidation", () => {
  it("groups rejected reasons sorted by frequency and caps samples", () => {
    const rejected = [
      { reason: "missing/short supporting quote", value: "foo" },
      { reason: "source_url was not in the retrieved set", value: "bar" },
      { reason: "missing/short supporting quote", value: "baz" },
    ];
    const audit = summarizeValidation(5, 1, 8, rejected);
    expect(audit.acceptedFacts).toBe(5);
    expect(audit.rejectedCount).toBe(3);
    expect(audit.conflictsCount).toBe(1);
    expect(audit.sourcesCount).toBe(8);
    expect(audit.byReason[0]).toEqual({ reason: "missing/short supporting quote", count: 2 });
    expect(audit.samples).toHaveLength(3);
  });
});

describe("CSV export safety", () => {
  it("neutralizes spreadsheet formula injection and escapes quotes", () => {
    expect(csvEscape('=SUM(A1:A2)')).toBe(`"'=SUM(A1:A2)"`);
    expect(csvEscape('He said "hi"')).toBe(`"He said ""hi"""`);
  });

  it("exports honest gaps for empty fields", () => {
    const csv = profileToCsv(sampleProfile());
    expect(csv).toContain("Derba Cement");
    expect(csv).toContain("not found in public sources");
    expect(csv).toContain("https://derbacement.com/about");
  });
});
