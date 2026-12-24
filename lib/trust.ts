import { FACT_FIELDS, type CompanyProfile, type FactField } from "./types";

export type SourceCategory = "official" | "government" | "news" | "reference" | "other";

export interface SourceCategoryStat {
  key: SourceCategory;
  count: number;
}

export interface TrustScorecard {
  totalFacts: number;
  totalSources: number;
  uniqueDomains: number;
  byCategory: SourceCategoryStat[];
  freshness: { recent12m: number; older: number; unknown: number };
  corroboration: {
    multiSourceFields: number;
    singleSourceFields: number;
    gapFields: number;
    totalFields: number;
  };
  byConfidence: { high: number; medium: number; low: number };
  tier: "strong" | "moderate" | "limited" | "unbuilt";
}

export interface ValidationReasonStat {
  reason: string;
  count: number;
}

export interface ValidationAudit {
  acceptedFacts: number;
  rejectedCount: number;
  conflictsCount: number;
  sourcesCount: number;
  byReason: ValidationReasonStat[];
  samples: { reason: string; value: string }[];
}

export function summarizeValidation(
  acceptedFacts: number,
  conflictsCount: number,
  sourcesCount: number,
  rejected: { reason: string; value: string }[],
): ValidationAudit {
  const counts = new Map<string, number>();
  for (const r of rejected) {
    const key = r.reason || "validation failed";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const byReason = [...counts.entries()]
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  return {
    acceptedFacts,
    rejectedCount: rejected.length,
    conflictsCount,
    sourcesCount,
    byReason,
    samples: rejected.slice(0, 12).map((r) => ({
      reason: r.reason,
      value: r.value.slice(0, 180),
    })),
  };
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

const GOV_PATTERNS = [".gov.et", ".gov", "ethiopia.gov", "ecae.com.et", "nbe.gov.et", "motri.gov.et"];
const NEWS_PATTERNS = [
  "addisfortune",
  "thereporterethiopia",
  "ethiopianmonitor",
  "addisstandard",
  "capitalethiopia",
  "shega.co",
  "fana",
  "ena.et",
  "bbc.",
  "reuters.",
  "bloomberg.",
  "businessinsider",
  "allafrica",
  "africanews",
  "2merkato",
  "borkena",
  "ethiopianbusinessreview",
  "birrmetrics",
  "ezega.com",
  "walta",
];
const REFERENCE_PATTERNS = [
  "wikipedia.org",
  "wikidata.org",
  "britannica.com",
  "opencorporates",
  "dnb.com",
  "zoominfo",
  "crunchbase",
  "worldbank.org",
  "ifc.org",
  "afdb.org",
];

function brandTokens(companyName: string): string[] {
  return companyName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !["ethiopia", "ethiopian", "company", "group", "limited", "share", "holding", "industry", "industries", "cement", "brewery", "soft", "drinks", "soap", "detergent", "bottling", "plc"].includes(w));
}

export function classifySourceCategory(url: string, companyName: string): SourceCategory {
  const host = hostnameOf(url);
  if (!host) return "other";
  if (GOV_PATTERNS.some((p) => host.includes(p))) return "government";
  if (NEWS_PATTERNS.some((p) => host.includes(p))) return "news";
  if (REFERENCE_PATTERNS.some((p) => host.includes(p))) return "reference";

  const compactHost = host.replace(/[^a-z0-9]/g, "");
  const tokens = brandTokens(companyName);
  if (tokens.some((t) => compactHost.includes(t))) return "official";

  return "other";
}

export function computeTrustScorecard(
  profile: CompanyProfile,
  now: Date = new Date(),
): TrustScorecard {
  const allFacts = [
    ...FACT_FIELDS.flatMap((f) => profile.facts[f.key]),
    ...profile.relationships.map((r) => r.fact),
  ];

  const categoryCounts = new Map<SourceCategory, number>([
    ["official", 0],
    ["government", 0],
    ["news", 0],
    ["reference", 0],
    ["other", 0],
  ]);

  const domains = new Set<string>();
  const sourceUrls = new Set<string>();
  for (const s of profile.sourcesUsed) {
    sourceUrls.add(s.url);
    const h = hostnameOf(s.url);
    if (h) domains.add(h);
  }
  for (const f of allFacts) {
    sourceUrls.add(f.sourceUrl);
    const h = hostnameOf(f.sourceUrl);
    if (h) domains.add(h);
  }

  // Classify unique sources used (or fact URLs when sourcesUsed is empty)
  const urlsToClassify = profile.sourcesUsed.length
    ? [...new Set(profile.sourcesUsed.map((s) => s.url))]
    : [...new Set(allFacts.map((f) => f.sourceUrl))];
  for (const url of urlsToClassify) {
    const cat = classifySourceCategory(url, profile.name);
    categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
  }

  const cutoffMs = now.getTime() - 365 * 24 * 60 * 60 * 1000;
  let recent12m = 0;
  let older = 0;
  let unknown = 0;
  for (const f of allFacts) {
    if (!f.sourceDate || f.sourceDate === "unknown" || !/^\d{4}-\d{2}-\d{2}$/.test(f.sourceDate)) {
      unknown++;
    } else {
      const ts = Date.parse(`${f.sourceDate}T00:00:00Z`);
      if (Number.isNaN(ts)) unknown++;
      else if (ts >= cutoffMs) recent12m++;
      else older++;
    }
  }

  let multiSourceFields = 0;
  let singleSourceFields = 0;
  let gapFields = 0;
  for (const field of FACT_FIELDS) {
    const items = profile.facts[field.key];
    if (items.length === 0) {
      gapFields++;
    } else {
      const fieldDomains = new Set(items.map((i) => hostnameOf(i.sourceUrl) || i.sourceUrl));
      if (fieldDomains.size >= 2) multiSourceFields++;
      else singleSourceFields++;
    }
  }

  const byConfidence = {
    high: allFacts.filter((f) => f.confidence === "high").length,
    medium: allFacts.filter((f) => f.confidence === "medium").length,
    low: allFacts.filter((f) => f.confidence === "low").length,
  };

  let tier: TrustScorecard["tier"] = "unbuilt";
  if (allFacts.length > 0) {
    if (uniqueDomainCount(domains) >= 3 && multiSourceFields >= 2 && byConfidence.high >= 3) {
      tier = "strong";
    } else if (uniqueDomainCount(domains) >= 2 && allFacts.length >= 4) {
      tier = "moderate";
    } else {
      tier = "limited";
    }
  }

  return {
    totalFacts: allFacts.length,
    totalSources: sourceUrls.size,
    uniqueDomains: domains.size,
    byCategory: [...categoryCounts.entries()].map(([key, count]) => ({ key, count })),
    freshness: { recent12m, older, unknown },
    corroboration: {
      multiSourceFields,
      singleSourceFields,
      gapFields,
      totalFields: FACT_FIELDS.length,
    },
    byConfidence,
    tier,
  };
}

function uniqueDomainCount(set: Set<string>): number {
  return set.size;
}

/** RFC 4180 CSV cell escaping with spreadsheet formula-injection neutralization. */
export function csvEscape(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function profileToCsv(profile: CompanyProfile): string {
  const header = ["company", "slug", "sector", "field", "value", "quote", "source_url", "source_date", "confidence"];
  const rows: string[][] = [header];

  for (const field of FACT_FIELDS) {
    const items = profile.facts[field.key as FactField];
    if (items.length === 0) {
      rows.push([profile.name, profile.slug, profile.sector, field.label, "not found in public sources", "", "", "", ""]);
    } else {
      for (const f of items) {
        rows.push([
          profile.name,
          profile.slug,
          profile.sector,
          field.label,
          f.value,
          f.quote,
          f.sourceUrl,
          f.sourceDate,
          f.confidence,
        ]);
      }
    }
  }

  for (const r of profile.relationships) {
    rows.push([
      profile.name,
      profile.slug,
      profile.sector,
      `Relationship (${r.relationType}): ${r.relatedName}`,
      r.fact.value,
      r.fact.quote,
      r.fact.sourceUrl,
      r.fact.sourceDate,
      r.fact.confidence,
    ]);
  }

  return rows.map((row) => row.map((cell) => csvEscape(cell)).join(",")).join("\n");
}
