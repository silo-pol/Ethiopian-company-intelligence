import { describe, expect, it } from "vitest";
import {
  exaErrorMessage,
  exaHeaders,
  exaRequestBody,
  exaSearchType,
  mapExaResults,
  selectSearchProvider,
} from "../lib/search";

describe("search provider selection", () => {
  it("prefers Exa when EXA_API_KEY is set, even if Tavily key also set", () => {
    expect(selectSearchProvider({ exaApiKey: "exa-test", tavilyApiKey: "tvly-test" })).toBe("exa");
    expect(selectSearchProvider({ exaApiKey: "exa-test" })).toBe("exa");
  });

  it("falls back to Tavily with key, then Tavily keyless", () => {
    expect(selectSearchProvider({ tavilyApiKey: "tvly-test" })).toBe("tavily-key");
    expect(selectSearchProvider({ exaApiKey: "  ", tavilyApiKey: "tvly-test" })).toBe("tavily-key");
    expect(selectSearchProvider({})).toBe("tavily-keyless");
    expect(selectSearchProvider({ exaApiKey: null, tavilyApiKey: "" })).toBe("tavily-keyless");
  });
});

describe("Exa request shape", () => {
  it("sends x-api-key header and trims whitespace", () => {
    expect(exaHeaders("  exa-test ")).toEqual({
      "Content-Type": "application/json",
      "x-api-key": "exa-test",
    });
  });

  it("builds a search body with contents and blocked domains excluded", () => {
    const body = exaRequestBody('"BGI Ethiopia" Ethiopia company overview', "auto");
    expect(body.query).toContain("BGI Ethiopia");
    expect(body.type).toBe("auto");
    expect(body.numResults).toBe(5);
    expect(body.excludeDomains).toEqual(
      expect.arrayContaining(["facebook.com", "linkedin.com", "instagram.com"]),
    );
    expect(body.contents.highlights).toBe(true);
    expect(body.contents.text.maxCharacters).toBeGreaterThan(0);
  });

  it("validates EXA_SEARCH_TYPE with auto default", () => {
    expect(exaSearchType("lite")).toBe("lite");
    expect(exaSearchType(" FAST ")).toBe("fast");
    expect(exaSearchType("bogus")).toBe("auto");
    expect(exaSearchType(undefined)).toBe("auto");
    expect(exaSearchType(null)).toBe("auto");
  });
});

describe("Exa response mapping", () => {
  it("maps url/title/date/content and drops blocked or thin results", () => {
    const mapped = mapExaResults([
      {
        url: "https://example.com/bgi",
        title: "BGI Ethiopia profile",
        publishedDate: "2026-01-15T10:00:00Z",
        text: "BGI Ethiopia is a brewery based in Addis Ababa. ".repeat(10),
        highlights: ["BGI Ethiopia brews St George beer."],
      },
      {
        url: "https://www.facebook.com/bgi",
        title: "FB",
        text: "x".repeat(500),
      },
      { url: "https://example.com/thin", title: "Thin", text: "too short" },
      { title: "No URL", text: "y".repeat(500) },
    ]);
    expect(mapped).toHaveLength(1);
    expect(mapped[0].url).toBe("https://example.com/bgi");
    expect(mapped[0].title).toBe("BGI Ethiopia profile");
    expect(mapped[0].date).toBe("2026-01-15");
    expect(mapped[0].content).toContain("St George");
    expect(mapped[0].content).toContain("brewery based in Addis Ababa");
  });

  it("uses highlights when text is missing and unknown date when absent", () => {
    const mapped = mapExaResults([
      {
        url: "https://example.com/news",
        highlights: ["Derba Cement announced an expansion of its plant capacity this year, ".repeat(3)],
      },
    ]);
    expect(mapped).toHaveLength(1);
    expect(mapped[0].date).toBe("unknown");
    expect(mapped[0].title).toBe("https://example.com/news");
  });

  it("handles empty/undefined results", () => {
    expect(mapExaResults(undefined)).toEqual([]);
    expect(mapExaResults(null)).toEqual([]);
    expect(mapExaResults([])).toEqual([]);
  });
});

describe("Exa error guidance", () => {
  it("names the fix for auth, credits and rate limits", () => {
    expect(exaErrorMessage(401, "")).toMatch(/EXA_API_KEY/);
    expect(exaErrorMessage(402, "")).toMatch(/credits/i);
    expect(exaErrorMessage(429, "")).toMatch(/rate-limited/i);
    expect(exaErrorMessage(500, "boom")).toMatch(/Exa search failed \(500\)/);
  });
});
