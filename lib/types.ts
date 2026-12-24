export interface Fact {
  value: string;
  sourceUrl: string;
  /** ISO date (YYYY-MM-DD) if known, otherwise "unknown" — never invented. */
  sourceDate: string;
  /** Exact supporting snippet from the source. Facts without a quote are rejected. */
  quote: string;
  confidence: "high" | "medium" | "low";
}

export interface Relationship {
  relatedName: string;
  relationType: "parent-group" | "subsidiary" | "owner" | "partner" | "shared-owner" | "other";
  fact: Fact;
}

export type FactField =
  | "overview"
  | "founded"
  | "headquarters"
  | "ownership"
  | "parentGroup"
  | "leaders"
  | "locations"
  | "sizeSignals"
  | "products"
  | "news"
  | "hiring"
  | "expansion";

export const FACT_FIELDS: { key: FactField; label: string; singleValue: boolean }[] = [
  { key: "overview", label: "What it does", singleValue: false },
  { key: "founded", label: "Founded", singleValue: true },
  { key: "headquarters", label: "Headquarters", singleValue: true },
  { key: "ownership", label: "Ownership", singleValue: false },
  { key: "parentGroup", label: "Parent group", singleValue: true },
  { key: "leaders", label: "Leaders", singleValue: false },
  { key: "locations", label: "Locations", singleValue: false },
  { key: "sizeSignals", label: "Size signals (branches, staff, capacity)", singleValue: false },
  { key: "products", label: "Products & services", singleValue: false },
  { key: "news", label: "Recent news", singleValue: false },
  { key: "hiring", label: "Hiring signals", singleValue: false },
  { key: "expansion", label: "Expansion signals", singleValue: false },
];

export interface CompanyProfile {
  slug: string;
  name: string;
  amharicName: string;
  aliases: string[];
  sector: string;
  facts: Record<FactField, Fact[]>;
  relationships: Relationship[];
  /** Fields where sources disagree — shown side by side, never silently resolved. */
  conflicts: { field: FactField; values: string[] }[];
  sourcesUsed: { url: string; title: string; date: string }[];
  builtAt: string | null;
  status: "seed" | "built" | "partial";
  notes: string[];
}

export interface SeedCompany {
  slug: string;
  name: string;
  amharicName: string;
  aliases: string[];
  sector: string;
}

export function emptyFacts(): Record<FactField, Fact[]> {
  return {
    overview: [], founded: [], headquarters: [], ownership: [], parentGroup: [],
    leaders: [], locations: [], sizeSignals: [], products: [], news: [], hiring: [], expansion: [],
  };
}

export function factCount(p: CompanyProfile): number {
  return FACT_FIELDS.reduce((n, f) => n + p.facts[f.key].length, 0) + p.relationships.length;
}

export function completeness(p: CompanyProfile): number {
  const filled = FACT_FIELDS.filter((f) => p.facts[f.key].length > 0).length;
  return Math.round((filled / FACT_FIELDS.length) * 100);
}
