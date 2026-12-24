import { describe, expect, it } from "vitest";
import { buildAssistantContext, detectLanguage } from "../lib/assistant-context";
import { SEED_COMPANIES } from "../lib/seed";
import { emptyFacts, type CompanyProfile } from "../lib/types";

const SAMPLE: CompanyProfile[] = SEED_COMPANIES.map((s) => ({
  ...s,
  facts:
    s.slug === "midroc-ethiopia"
      ? {
          ...emptyFacts(),
          ownership: [
            {
              value: "Owned by Mohammed Al-Amoudi",
              sourceUrl: "https://example.com/midroc",
              sourceDate: "2026-01-10",
              quote: "MIDROC is owned by Sheikh Mohammed Al-Amoudi",
              confidence: "high",
            },
          ],
        }
      : emptyFacts(),
  relationships: [],
  conflicts: [],
  sourcesUsed: [],
  builtAt: null,
  status: s.slug === "midroc-ethiopia" ? "built" : "seed",
  notes: [],
}));

describe("detectLanguage", () => {
  it("detects Amharic when Ethiopic script is present", () => {
    expect(detectLanguage("የMIDROC ኢትዮጵያ ባለቤት ማን ነው?", "en")).toBe("am");
    expect(detectLanguage("Who owns MIDROC Ethiopia?", "am")).toBe("en");
  });
});

describe("buildAssistantContext", () => {
  it("matches Amharic ownership questions and suggests profile + graph links", () => {
    const ctx = buildAssistantContext("የMIDROC ኢትዮጵያ ባለቤት ማን ነው?", SAMPLE, "am");
    expect(ctx.matchedCompanies.some((c) => c.slug === "midroc-ethiopia")).toBe(true);
    expect(ctx.contextSummary).toContain("Mohammed Al-Amoudi");
    expect(ctx.suggestedLinks.some((l) => l.href === "/companies/midroc-ethiopia")).toBe(true);
    expect(ctx.suggestedLinks.some((l) => l.href === "/graph")).toBe(true);
  });

  it("matches cement sector queries in Amharic and English", () => {
    const ctxAm = buildAssistantContext("በኢትዮጵያ ያሉ የሲሚንቶ አምራቾችን አሳየኝ።", SAMPLE, "am");
    expect(ctxAm.suggestedLinks.some((l) => l.href.includes("Cement"))).toBe(true);
    expect(ctxAm.contextSummary).toContain("Derba Cement");
  });

  it("suggests compare link for comparison prompts and flags unbuilt companies honestly", () => {
    const ctx = buildAssistantContext("Compare Dashen Brewery and Heineken Ethiopia", SAMPLE, "en");
    expect(ctx.matchedCompanies.map((c) => c.slug)).toEqual(
      expect.arrayContaining(["dashen-brewery", "heineken-ethiopia"]),
    );
    expect(ctx.suggestedLinks.some((l) => l.kind === "compare")).toBe(true);
    expect(ctx.contextSummary).toContain("0 sourced facts");
  });
});
