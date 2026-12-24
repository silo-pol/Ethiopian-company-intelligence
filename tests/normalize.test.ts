import { describe, expect, it } from "vitest";
import { matchesQuery, normalizeName, slugify } from "../lib/normalize";

describe("normalizeName", () => {
  it("ignores legal suffixes and punctuation", () => {
    expect(normalizeName("BGI Ethiopia PLC")).toBe(normalizeName("BGI Ethiopia"));
    expect(normalizeName("Dashen Brewery S.C.")).toBe("dashen brewery");
  });

  it("folds Ethiopic homophones", () => {
    expect(normalizeName("ሐበሻ ሲሚንቶ")).toBe(normalizeName("ሀበሻ ሲሚንቶ"));
  });
});

describe("matchesQuery", () => {
  it("matches English and Amharic aliases", () => {
    const fields = ["MIDROC Ethiopia", "ሚድሮክ ኢትዮጵያ", "MIDROC Ethiopia PLC"];
    expect(matchesQuery("midroc", fields)).toBe(true);
    expect(matchesQuery("ሚድሮክ", fields)).toBe(true);
    expect(matchesQuery("derba", fields)).toBe(false);
  });
});

describe("slugify", () => {
  it("makes url-safe slugs", () => {
    expect(slugify("Repi Soap & Detergent")).toBe("repi-soap-detergent");
  });
});
