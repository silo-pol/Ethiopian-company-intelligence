import { describe, expect, it } from "vitest";
import { validateExtraction } from "../lib/validate";
import { MAX_SOURCE_CONTENT_CHARS, sourceTextForGemini } from "../lib/gemini";

const URL_A = "https://example.com/a";
const URL_B = "https://example.com/b";

const SOURCES = new Map<string, string>([
  [
    URL_A,
    "BGI Ethiopia is headquartered in Addis Ababa, Ethiopia. " +
      "The brewery was founded in 1998 by Castel Group. " +
      "Call +251 911 234 567 or ceo@personal.example for info directly from the office. " +
      "ሐበሻ ሲሚንቶ ኣዲስ ኣበባ ውስጥ ይገኛል። በ2001 ዓ.ም. የተመሠረተ ኩባንያ ነው።",
  ],
  [
    URL_B,
    "Established in 2001, the company operates a cement plant in Holeta. " +
      "Its parent group is listed as MIDROC Ethiopia in annual reports.",
  ],
]);

describe("validateExtraction", () => {
  it("accepts a real quote even with whitespace, punctuation, and case differences", () => {
    const r = validateExtraction(
      {
        facts: {
          headquarters: [
            {
              value: "Addis Ababa",
              sourceUrl: URL_A,
              sourceDate: "2025-01-15",
              quote: "HEADQUARTERED   in,  addis-ababa  Ethiopia!",
              confidence: "high",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.headquarters).toHaveLength(1);
    expect(r.rejected).toHaveLength(0);
  });

  it("rejects an invented or paraphrased quote not present in the cited source", () => {
    const r = validateExtraction(
      {
        facts: {
          founded: [
            {
              value: "1998",
              sourceUrl: URL_A,
              sourceDate: "2025-01-15",
              quote: "started brewing beer back in 1998",
              confidence: "high",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.founded).toHaveLength(0);
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0].reason).toMatch(/quote not found in cited source text/);
  });

  it("rejects a real quote cited to the wrong source URL", () => {
    const r = validateExtraction(
      {
        facts: {
          locations: [
            {
              value: "Holeta",
              sourceUrl: URL_A, // quote actually lives in URL_B
              sourceDate: "2025-02-01",
              quote: "operates a cement plant in Holeta",
              confidence: "high",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.locations).toHaveLength(0);
    expect(r.rejected[0].reason).toMatch(/quote not found in cited source text/);
  });

  it("accepts an Amharic quote with Ethiopic homophone and punctuation differences", () => {
    // Source has: ሐበሻ ሲሚንቶ ኣዲስ ኣበባ ውስጥ ይገኛል። በ2001 ዓ.ም. የተመሠረተ ኩባንያ ነው።
    // Quote swaps: ሐ->ሀ, ኣ->አ, ዓ->አ, ሠ->ሰ and omits Ethiopic punctuation.
    const r = validateExtraction(
      {
        facts: {
          overview: [
            {
              value: "Located in Addis Ababa",
              sourceUrl: URL_A,
              sourceDate: "2025-03-01",
              quote: "ሀበሻ ሲሚንቶ አዲስ አበባ ውስጥ ይገኛል በ2001 አ ም የተመሰረተ",
              confidence: "high",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.overview).toHaveLength(1);
    expect(r.rejected).toHaveLength(0);
  });

  it("rejects an invented Amharic quote", () => {
    const r = validateExtraction(
      {
        facts: {
          overview: [
            {
              value: "Founded in Mekelle",
              sourceUrl: URL_A,
              sourceDate: "2025-03-01",
              quote: "በመቀሌ ከተማ ውስጥ የተመሠረተ ታላቅ ፋብሪካ ነው",
              confidence: "high",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.overview).toHaveLength(0);
    expect(r.rejected[0].reason).toMatch(/quote not found in cited source text/);
  });

  it("rejects relationships whose quote is invented or from the wrong source", () => {
    const r = validateExtraction(
      {
        relationships: [
          {
            relatedName: "MIDROC Ethiopia",
            relationType: "parent-group",
            fact: {
              value: "Parent group is MIDROC Ethiopia",
              sourceUrl: URL_A, // wrong source; lives in URL_B
              sourceDate: "2025-02-01",
              quote: "Its parent group is listed as MIDROC Ethiopia",
              confidence: "high",
            },
          },
          {
            relatedName: "Castel Group",
            relationType: "owner",
            fact: {
              value: "Founded by Castel Group",
              sourceUrl: URL_A,
              sourceDate: "2025-01-15",
              quote: "was founded in 1998 by Castel Group",
              confidence: "high",
            },
          },
        ],
      },
      SOURCES,
    );
    expect(r.relationships).toHaveLength(1);
    expect(r.relationships[0].relatedName).toBe("Castel Group");
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0].reason).toMatch(/quote not found in cited source text/);
  });

  it("rejects quotes that fall outside the text slice sent to Gemini", () => {
    const fullContent = "A".repeat(MAX_SOURCE_CONTENT_CHARS) + " late hidden fact founded in 1985.";
    const truncated = new Map([[URL_A, sourceTextForGemini({ content: fullContent })]]);
    const r = validateExtraction(
      {
        facts: {
          founded: [
            {
              value: "1985",
              sourceUrl: URL_A,
              sourceDate: "unknown",
              quote: "late hidden fact founded in 1985",
              confidence: "medium",
            },
          ],
        },
      },
      truncated,
    );
    expect(r.facts.founded).toHaveLength(0);
    expect(r.rejected[0].reason).toMatch(/quote not found in cited source text/);
  });

  it("rejects facts citing a URL that was not retrieved (hallucinated source)", () => {
    const r = validateExtraction(
      {
        facts: {
          founded: [
            {
              value: "1998",
              sourceUrl: "https://made-up.example/x",
              sourceDate: "2025-01-01",
              quote: "was founded in 1998 by Castel Group",
              confidence: "high",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.founded).toHaveLength(0);
    expect(r.rejected[0].reason).toMatch(/not in the retrieved set/);
  });

  it("rejects facts without a supporting quote", () => {
    const r = validateExtraction(
      {
        facts: {
          founded: [
            {
              value: "1998",
              sourceUrl: URL_A,
              sourceDate: "2025-01-01",
              quote: "",
              confidence: "high",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.founded).toHaveLength(0);
  });

  it("surfaces conflicts on single-value fields instead of choosing", () => {
    const r = validateExtraction(
      {
        facts: {
          founded: [
            {
              value: "1998",
              sourceUrl: URL_A,
              sourceDate: "2024-05-01",
              quote: "was founded in 1998 by",
              confidence: "medium",
            },
            {
              value: "2001",
              sourceUrl: URL_B,
              sourceDate: "2025-02-01",
              quote: "Established in 2001, the company",
              confidence: "medium",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.founded).toHaveLength(2);
    expect(r.conflicts).toEqual([{ field: "founded", values: ["1998", "2001"] }]);
  });

  it("strips phone numbers and personal emails while still verifying genuine quotes", () => {
    const r = validateExtraction(
      {
        facts: {
          overview: [
            {
              value: "Call +251 911 234 567 or ceo@personal.example for info",
              sourceUrl: URL_A,
              sourceDate: "unknown",
              quote: "Call +251 911 234 567 or ceo@personal.example for info",
              confidence: "low",
            },
          ],
        },
      },
      SOURCES,
    );
    expect(r.facts.overview).toHaveLength(1);
    expect(r.facts.overview[0].value).not.toMatch(/911|ceo@/);
    expect(r.facts.overview[0].quote).not.toMatch(/911|ceo@/);
  });

  it("rejects login-walled social sources and excluded directory aggregators", () => {
    const blocked = new Map([
      ["https://www.facebook.com/x", "a brewery based in Ethiopia"],
      ["https://exa.ai/library/organization/abc", "Headquarters: Addis Ababa, Ethiopia"],
      ["https://brand.com/brandpedia/example", "A company operating in Addis Ababa"],
    ]);
    const r = validateExtraction(
      {
        facts: {
          overview: [
            {
              value: "A brewery",
              sourceUrl: "https://www.facebook.com/x",
              sourceDate: "2025-01-01",
              quote: "a brewery based in Ethiopia",
              confidence: "high",
            },
            {
              value: "Addis Ababa",
              sourceUrl: "https://exa.ai/library/organization/abc",
              sourceDate: "unknown",
              quote: "Headquarters: Addis Ababa, Ethiopia",
              confidence: "high",
            },
            {
              value: "Operating in Addis Ababa",
              sourceUrl: "https://brand.com/brandpedia/example",
              sourceDate: "2026-01-01",
              quote: "A company operating in Addis Ababa",
              confidence: "high",
            },
          ],
        },
      },
      blocked,
    );
    expect(r.facts.overview).toHaveLength(0);
    expect(r.rejected).toHaveLength(3);
    expect(r.rejected.every((x) => x.reason === "non-public source")).toBe(true);
  });
});
