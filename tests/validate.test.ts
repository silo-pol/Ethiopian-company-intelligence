import { describe, expect, it } from "vitest";
import { validateExtraction } from "../lib/validate";

const URLS = ["https://example.com/a", "https://example.com/b"];

describe("validateExtraction", () => {
  it("accepts a fact with quote and retrieved source", () => {
    const r = validateExtraction(
      { facts: { headquarters: [{ value: "Addis Ababa", sourceUrl: URLS[0], sourceDate: "2025-01-15", quote: "headquartered in Addis Ababa, Ethiopia", confidence: "high" }] } },
      URLS,
    );
    expect(r.facts.headquarters).toHaveLength(1);
    expect(r.rejected).toHaveLength(0);
  });

  it("rejects facts citing a URL that was not retrieved (hallucinated source)", () => {
    const r = validateExtraction(
      { facts: { founded: [{ value: "1998", sourceUrl: "https://made-up.example/x", sourceDate: "2025-01-01", quote: "founded in the year 1998", confidence: "high" }] } },
      URLS,
    );
    expect(r.facts.founded).toHaveLength(0);
    expect(r.rejected[0].reason).toMatch(/not in the retrieved set/);
  });

  it("rejects facts without a supporting quote", () => {
    const r = validateExtraction(
      { facts: { founded: [{ value: "1998", sourceUrl: URLS[0], sourceDate: "2025-01-01", quote: "", confidence: "high" }] } },
      URLS,
    );
    expect(r.facts.founded).toHaveLength(0);
  });

  it("surfaces conflicts on single-value fields instead of choosing", () => {
    const r = validateExtraction(
      {
        facts: {
          founded: [
            { value: "1998", sourceUrl: URLS[0], sourceDate: "2024-05-01", quote: "was founded in 1998 by", confidence: "medium" },
            { value: "2001", sourceUrl: URLS[1], sourceDate: "2025-02-01", quote: "established in 2001, the company", confidence: "medium" },
          ],
        },
      },
      URLS,
    );
    expect(r.facts.founded).toHaveLength(2);
    expect(r.conflicts).toEqual([{ field: "founded", values: ["1998", "2001"] }]);
  });

  it("strips phone numbers and personal emails", () => {
    const r = validateExtraction(
      { facts: { overview: [{ value: "Call +251 911 234 567 or ceo@personal.example for info", sourceUrl: URLS[0], sourceDate: "unknown", quote: "contact the company office directly", confidence: "low" }] } },
      URLS,
    );
    expect(r.facts.overview[0].value).not.toMatch(/911|ceo@/);
  });

  it("rejects login-walled social sources", () => {
    const r = validateExtraction(
      { facts: { overview: [{ value: "A brewery", sourceUrl: "https://www.facebook.com/x", sourceDate: "2025-01-01", quote: "a brewery based in Ethiopia", confidence: "high" }] } },
      ["https://www.facebook.com/x"],
    );
    expect(r.facts.overview).toHaveLength(0);
  });
});
