import type { CompanyProfile } from "@/lib/types";

/**
 * Simplified 59-point geographic outline of Ethiopia derived from Natural Earth
 * GeoJSON (johan/world.geo.json countries/ETH.geo.json), projected into SVG
 * viewBox 0 0 640 500 with cos(9°) equirectangular scaling.
 */
export const ETHIOPIA_PATH =
  "M 236.4 52.0 L 257.0 67.6 L 276.9 59.5 L 285.0 66.7 L 308.3 67.1 L 337.8 80.9 L 346.6 92.7 L 361.6 103.7 L 375.5 123.9 L 387.1 135.0 L 375.2 150.1 L 363.7 166.2 L 366.4 175.7 L 366.9 186.2 L 385.8 186.7 L 394.0 184.3 L 401.5 190.4 L 394.1 202.6 L 406.7 221.5 L 419.2 238.0 L 432.1 250.2 L 542.9 291.0 L 571.5 290.8 L 475.7 393.8 L 431.5 395.3 L 401.3 419.5 L 379.6 420.1 L 370.3 430.9 L 347.1 430.9 L 333.4 419.3 L 302.5 433.7 L 292.5 448.0 L 269.9 445.3 L 262.3 441.3 L 254.4 442.3 L 243.7 441.9 L 200.8 412.8 L 177.2 412.8 L 165.6 401.5 L 165.6 382.2 L 148.0 376.5 L 128.0 339.1 L 112.5 331.2 L 106.5 317.4 L 89.4 300.7 L 68.5 298.3 L 80.1 278.7 L 98.1 277.9 L 103.1 267.4 L 102.7 236.5 L 112.7 200.6 L 128.8 191.0 L 132.2 177.0 L 146.7 150.7 L 167.2 133.7 L 181.0 99.9 L 186.4 70.4 L 225.8 77.6 L 236.4 52.0 Z";

export interface EthiopiaCity {
  id: string;
  name: string;
  amName: string;
  region: string;
  regionAm: string;
  /** Projected SVG coordinates inside viewBox 0 0 640 500 */
  x: number;
  y: number;
  /** Visual node tier (radius & emphasis) */
  tier: "hub" | "major" | "regional";
  /** Label placement relative to dot */
  labelOffset: { dx: number; dy: number; anchor: "start" | "middle" | "end" };
  /** Hide label on ultra-small viewports for legibility */
  showOnMobile: boolean;
  /** Text tokens matched ONLY against sourced HQ / location facts */
  matchTerms: string[];
}

export const ETHIOPIA_CITIES: EthiopiaCity[] = [
  {
    id: "addis-ababa",
    name: "Addis Ababa",
    amName: "አዲስ አበባ",
    region: "Addis Ababa City Admin",
    regionAm: "አዲስ አበባ ከተማ አስተዳደር",
    x: 264.7,
    y: 255.5,
    tier: "hub",
    labelOffset: { dx: -13, dy: -11, anchor: "end" },
    showOnMobile: true,
    matchTerms: ["addis ababa", "addis", "አዲስ አበባ"],
  },
  {
    id: "dire-dawa",
    name: "Dire Dawa",
    amName: "ድሬዳዋ",
    region: "Dire Dawa City Admin",
    regionAm: "ድሬዳዋ ከተማ አስተዳደር",
    x: 370.5,
    y: 236.0,
    tier: "major",
    labelOffset: { dx: -2, dy: -13, anchor: "middle" },
    showOnMobile: true,
    matchTerms: ["dire dawa", "ድሬዳዋ"],
  },
  {
    id: "hawassa",
    name: "Hawassa",
    amName: "ሀዋሳ",
    region: "Sidama Region",
    regionAm: "ሲዳማ ክልል",
    x: 255.9,
    y: 323.5,
    tier: "major",
    labelOffset: { dx: 12, dy: 4, anchor: "start" },
    showOnMobile: true,
    matchTerms: ["hawassa", "awasa", "ሀዋሳ", "ሐዋሳ"],
  },
  {
    id: "bahir-dar",
    name: "Bahir Dar",
    amName: "ባሕር ዳር",
    region: "Amhara Region",
    regionAm: "አማራ ክልል",
    x: 218.9,
    y: 167.6,
    tier: "major",
    labelOffset: { dx: -12, dy: 4, anchor: "end" },
    showOnMobile: true,
    matchTerms: ["bahir dar", "ባሕር ዳር", "ባህር ዳር"],
  },
  {
    id: "gondar",
    name: "Gondar",
    amName: "ጎንደር",
    region: "Amhara Region",
    regionAm: "አማራ ክልል",
    x: 221.6,
    y: 133.0,
    tier: "regional",
    labelOffset: { dx: -12, dy: 4, anchor: "end" },
    showOnMobile: false,
    matchTerms: ["gondar", "gonder", "ጎንደር"],
  },
  {
    id: "mekelle",
    name: "Mekelle",
    amName: "መቀሌ",
    region: "Tigray Region",
    regionAm: "ትግራይ ክልል",
    x: 289.4,
    y: 102.1,
    tier: "major",
    labelOffset: { dx: 12, dy: 4, anchor: "start" },
    showOnMobile: true,
    matchTerms: ["mekelle", "mekele", "መቀሌ", "መቐለ"],
  },
  {
    id: "jimma",
    name: "Jimma",
    amName: "ጅማ",
    region: "Oromia Region",
    regionAm: "ኦሮሚያ ክልል",
    x: 199.9,
    y: 302.2,
    tier: "regional",
    labelOffset: { dx: -11, dy: 14, anchor: "end" },
    showOnMobile: true,
    matchTerms: ["jimma", "jima", "ጅማ"],
  },
  {
    id: "adama",
    name: "Adama",
    amName: "አዳማ",
    region: "Oromia Region",
    regionAm: "ኦሮሚያ ክልል",
    x: 282.6,
    y: 272.3,
    tier: "regional",
    labelOffset: { dx: 11, dy: 13, anchor: "start" },
    showOnMobile: false,
    matchTerms: ["adama", "nazret", "nazareth", "አዳማ"],
  },
  {
    id: "dessie",
    name: "Dessie",
    amName: "ደሴ",
    region: "Amhara Region",
    regionAm: "አማራ ክልል",
    x: 294.9,
    y: 183.4,
    tier: "regional",
    labelOffset: { dx: 11, dy: 4, anchor: "start" },
    showOnMobile: false,
    matchTerms: ["dessie", "dese", "ደሴ"],
  },
  {
    id: "jijiga",
    name: "Jijiga",
    amName: "ጅግጅጋ",
    region: "Somali Region",
    regionAm: "ሶማሌ ክልል",
    x: 402.3,
    y: 244.5,
    tier: "regional",
    labelOffset: { dx: 11, dy: 15, anchor: "start" },
    showOnMobile: true,
    matchTerms: ["jijiga", "jigjiga", "ጅግጅጋ"],
  },
];

export interface NetworkCorridor {
  id: string;
  from: string;
  to: string;
  color: "teal" | "gold";
  /** Curvature offset perpendicular to the segment */
  bend: number;
  /** Optional traveling light particle speed in seconds */
  pulseSec?: number;
  showOnMobile: boolean;
}

/**
 * Inter-regional geographic corridors connecting Ethiopia's major cities.
 * Always presented as an illustrative geographic coverage concept — never as
 * verified business ownership or trade relationships.
 */
export const NETWORK_CORRIDORS: NetworkCorridor[] = [
  // Northern loop
  { id: "gondar-mekelle", from: "gondar", to: "mekelle", color: "teal", bend: -22, pulseSec: 6.2, showOnMobile: true },
  { id: "bahirdar-gondar", from: "bahir-dar", to: "gondar", color: "teal", bend: -12, showOnMobile: false },
  { id: "mekelle-dessie", from: "mekelle", to: "dessie", color: "gold", bend: 20, pulseSec: 5.5, showOnMobile: true },
  { id: "bahirdar-dessie", from: "bahir-dar", to: "dessie", color: "teal", bend: -16, showOnMobile: false },
  // Central backbone
  { id: "bahirdar-addis", from: "bahir-dar", to: "addis-ababa", color: "gold", bend: -26, pulseSec: 5.8, showOnMobile: true },
  { id: "dessie-addis", from: "dessie", to: "addis-ababa", color: "teal", bend: 14, showOnMobile: true },
  // Eastern trade corridor
  { id: "dessie-diredawa", from: "dessie", to: "dire-dawa", color: "teal", bend: -28, pulseSec: 6.8, showOnMobile: true },
  { id: "addis-adama", from: "addis-ababa", to: "adama", color: "gold", bend: -8, showOnMobile: false },
  { id: "adama-diredawa", from: "adama", to: "dire-dawa", color: "gold", bend: -22, pulseSec: 5.2, showOnMobile: true },
  { id: "diredawa-jijiga", from: "dire-dawa", to: "jijiga", color: "teal", bend: -10, pulseSec: 4.8, showOnMobile: true },
  // Southern & western corridors
  { id: "addis-jimma", from: "addis-ababa", to: "jimma", color: "teal", bend: -18, pulseSec: 5.6, showOnMobile: true },
  { id: "jimma-hawassa", from: "jimma", to: "hawassa", color: "teal", bend: 22, showOnMobile: true },
  { id: "addis-hawassa", from: "addis-ababa", to: "hawassa", color: "gold", bend: -14, pulseSec: 5.3, showOnMobile: true },
  { id: "adama-hawassa", from: "adama", to: "hawassa", color: "teal", bend: 16, showOnMobile: false },
  { id: "hawassa-diredawa", from: "hawassa", to: "dire-dawa", color: "teal", bend: 32, showOnMobile: false },
];

export function corridorPath(from: EthiopiaCity, to: EthiopiaCity, bend: number): string {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.max(Math.hypot(dx, dy), 1);
  const cx = mx + (-dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M ${from.x} ${from.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${to.x} ${to.y}`;
}

export interface CompanyCityEvidence {
  company: CompanyProfile;
  cityId: string;
  cityName: string;
  field: "headquarters" | "locations";
  value: string;
  sourceUrl: string;
  sourceDate: string;
}

/**
 * Extracts verified company-to-city evidence strictly from SOURCED
 * `headquarters` and `locations` facts. Never guesses from company names.
 */
export function extractCompanyLocations(companies: CompanyProfile[]): CompanyCityEvidence[] {
  const evidence: CompanyCityEvidence[] = [];
  const seen = new Set<string>();

  for (const company of companies) {
    const entries: { field: "headquarters" | "locations"; value: string; sourceUrl: string; sourceDate: string }[] = [
      ...company.facts.headquarters.map((f) => ({
        field: "headquarters" as const,
        value: f.value,
        sourceUrl: f.sourceUrl,
        sourceDate: f.sourceDate,
      })),
      ...company.facts.locations.map((f) => ({
        field: "locations" as const,
        value: f.value,
        sourceUrl: f.sourceUrl,
        sourceDate: f.sourceDate,
      })),
    ];

    for (const entry of entries) {
      if (!entry.sourceUrl) continue;
      const lower = entry.value.toLowerCase();
      for (const city of ETHIOPIA_CITIES) {
        if (!city.matchTerms.some((term) => lower.includes(term))) continue;
        const key = `${company.slug}|${city.id}`;
        // Dedupe per company+city, preferring headquarters over branch location.
        if (seen.has(key)) continue;
        seen.add(key);
        evidence.push({
          company,
          cityId: city.id,
          cityName: city.name,
          field: entry.field,
          value: entry.value,
          sourceUrl: entry.sourceUrl,
          sourceDate: entry.sourceDate,
        });
      }
    }
  }
  return evidence;
}

/** Matches companies strictly from their SOURCED headquarters & locations facts. */
export function matchCompaniesToCities(companies: CompanyProfile[]): Record<string, CompanyProfile[]> {
  const map: Record<string, CompanyProfile[]> = {};
  for (const city of ETHIOPIA_CITIES) map[city.id] = [];

  for (const ev of extractCompanyLocations(companies)) {
    map[ev.cityId].push(ev.company);
  }
  return map;
}

/** Ranks cities with verified documented companies (highest first). */
export function rankCitiesByCompanies(
  companies: CompanyProfile[],
): { city: EthiopiaCity; count: number }[] {
  const byCity = matchCompaniesToCities(companies);
  return ETHIOPIA_CITIES.map((city) => ({ city, count: byCity[city.id]?.length ?? 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count || a.city.name.localeCompare(b.city.name));
}
