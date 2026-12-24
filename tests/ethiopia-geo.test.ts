import { describe, expect, it } from "vitest";
import {
  ETHIOPIA_CITIES,
  ETHIOPIA_PATH,
  NETWORK_CORRIDORS,
  extractCompanyLocations,
  matchCompaniesToCities,
  rankCitiesByCompanies,
} from "../lib/ethiopia-geo";
import { emptyFacts, type CompanyProfile } from "../lib/types";

describe("ethiopia-geo", () => {
  it("includes an accurate Ethiopia outline and all 10 requested cities", () => {
    expect(ETHIOPIA_PATH.startsWith("M ")).toBe(true);
    expect(ETHIOPIA_PATH.endsWith(" Z")).toBe(true);
    const ids = ETHIOPIA_CITIES.map((c) => c.id);
    for (const req of [
      "addis-ababa",
      "dire-dawa",
      "hawassa",
      "bahir-dar",
      "gondar",
      "mekelle",
      "jimma",
      "adama",
      "dessie",
      "jijiga",
    ]) {
      expect(ids).toContain(req);
    }
    for (const c of NETWORK_CORRIDORS) {
      expect(ids).toContain(c.from);
      expect(ids).toContain(c.to);
    }
  });

  it("extracts company-city evidence only from sourced HQ/locations with URLs", () => {
    const companies: CompanyProfile[] = [
      {
        slug: "unbuilt-co",
        name: "Addis Example Co", // name mentions Addis, NO sourced location fact
        amharicName: "",
        aliases: [],
        sector: "Test",
        facts: emptyFacts(),
        relationships: [],
        conflicts: [],
        sourcesUsed: [],
        builtAt: null,
        status: "seed",
        notes: [],
      },
      {
        slug: "sourced-co",
        name: "Sourced Cement",
        amharicName: "",
        aliases: [],
        sector: "Cement",
        facts: {
          ...emptyFacts(),
          headquarters: [
            { value: "Dire Dawa, Ethiopia", sourceUrl: "https://example.com/dd", sourceDate: "2026-01-01", quote: "located in Dire Dawa", confidence: "high" },
          ],
          locations: [
            { value: "Hawassa branch", sourceUrl: "https://example.com/hw", sourceDate: "2026-02-01", quote: "branch in Hawassa", confidence: "high" },
            { value: "Bahir Dar depot (unsourced)", sourceUrl: "", sourceDate: "unknown", quote: "unsourced", confidence: "low" },
          ],
        },
        relationships: [],
        conflicts: [],
        sourcesUsed: [],
        builtAt: "2026-02-01T00:00:00Z",
        status: "built",
        notes: [],
      },
    ];

    const ev = extractCompanyLocations(companies);
    expect(ev.map((e) => e.cityId)).toEqual(["dire-dawa", "hawassa"]);
    expect(ev[0].field).toBe("headquarters");
    expect(ev[0].sourceUrl).toBe("https://example.com/dd");

    const mapped = matchCompaniesToCities(companies);
    expect(mapped["addis-ababa"]).toHaveLength(0);
    expect(mapped["bahir-dar"]).toHaveLength(0); // dropped because sourceUrl was empty
    expect(mapped["dire-dawa"].map((c) => c.slug)).toEqual(["sourced-co"]);
    expect(mapped["hawassa"].map((c) => c.slug)).toEqual(["sourced-co"]);

    const ranked = rankCitiesByCompanies(companies);
    expect(ranked.map((r) => r.city.id)).toEqual(["dire-dawa", "hawassa"]);
  });
});
