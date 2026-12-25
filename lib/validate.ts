import { FACT_FIELDS, emptyFacts, type CompanyProfile, type Fact, type FactField, type Relationship } from "./types";
import { normalizeForQuoteMatch, normalizeName, stripPersonalDetails } from "./normalize";

export interface RawExtraction {
  amharicName?: string;
  aliases?: string[];
  sector?: string;
  facts?: Partial<Record<FactField, Fact[]>>;
  relationships?: Relationship[];
}

export interface ValidationResult {
  facts: Record<FactField, Fact[]>;
  relationships: Relationship[];
  conflicts: CompanyProfile["conflicts"];
  rejected: { reason: string; value: string }[];
}

const BLOCKED_HOSTS = [
  "facebook.com",
  "linkedin.com",
  "instagram.com",
  "t.me/private",
  "brand.com",
  "exa.ai/library",
];

export function isPublicSource(url: string): boolean {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return false;
    return !BLOCKED_HOSTS.some((h) => u.hostname.includes(h) || url.includes(h));
  } catch {
    return false;
  }
}

function cleanFact(
  f: Fact,
  normalizedSources: ReadonlyMap<string, string>,
  rejected: ValidationResult["rejected"],
): Fact | null {
  const rawQuote = String(f?.quote ?? "");
  const value = stripPersonalDetails(String(f?.value ?? ""));
  const quote = stripPersonalDetails(rawQuote);
  const sourceUrl = String(f?.sourceUrl ?? "").trim();
  if (!value) { rejected.push({ reason: "empty value", value }); return null; }
  if (!quote || quote.length < 12) { rejected.push({ reason: "missing/short supporting quote", value }); return null; }
  if (!normalizedSources.has(sourceUrl)) { rejected.push({ reason: "source_url was not in the retrieved set", value }); return null; }
  if (!isPublicSource(sourceUrl)) { rejected.push({ reason: "non-public source", value }); return null; }

  // Strict quote-in-source check against the exact retrieved text of THIS source URL.
  // Match rawQuote before personal-detail redaction so genuine quotes with phones/emails
  // are still verified, while the stored quote remains redacted.
  const normQuote = normalizeForQuoteMatch(rawQuote);
  if (!normQuote || normQuote.length < 8) {
    rejected.push({ reason: "missing/short supporting quote", value });
    return null;
  }
  const paddedSource = ` ${normalizedSources.get(sourceUrl)!} `;
  if (!paddedSource.includes(` ${normQuote} `)) {
    rejected.push({ reason: "quote not found in cited source text", value });
    return null;
  }

  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(f.sourceDate)) ? String(f.sourceDate) : "unknown";
  const confidence = ["high", "medium", "low"].includes(f.confidence) ? f.confidence : "low";
  return { value, quote, sourceUrl, sourceDate: date, confidence };
}

/**
 * The trust layer. The LLM proposes; this code disposes.
 * - Facts and relationships must cite a URL that was actually retrieved.
 * - Their quote must appear in the exact retrieved text of that own source URL
 *   (tolerating only whitespace, punctuation, case and Ethiopic homophones).
 * - Phone numbers / personal emails are stripped.
 * - Conflicts on single-value fields are surfaced, never silently resolved.
 */
export function validateExtraction(
  raw: RawExtraction,
  retrievedSources: ReadonlyMap<string, string>,
): ValidationResult {
  const normalizedSources = new Map<string, string>();
  for (const [url, text] of retrievedSources) {
    normalizedSources.set(url.trim(), normalizeForQuoteMatch(text ?? ""));
  }
  const rejected: ValidationResult["rejected"] = [];
  const facts = emptyFacts();

  for (const { key } of FACT_FIELDS) {
    const list = Array.isArray(raw.facts?.[key]) ? raw.facts[key]! : [];
    const seen = new Set<string>();
    for (const f of list) {
      const clean = cleanFact(f, normalizedSources, rejected);
      if (!clean) continue;
      const dedupeKey = normalizeName(clean.value) + "|" + clean.sourceUrl;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      facts[key].push(clean);
    }
  }

  const relationships: Relationship[] = [];
  for (const r of Array.isArray(raw.relationships) ? raw.relationships : []) {
    if (!r?.relatedName || !r?.fact) continue;
    const clean = cleanFact(r.fact, normalizedSources, rejected);
    if (!clean) continue;
    relationships.push({
      relatedName: stripPersonalDetails(String(r.relatedName)),
      relationType: ["parent-group", "subsidiary", "owner", "partner", "shared-owner", "other"].includes(r.relationType)
        ? r.relationType : "other",
      fact: clean,
    });
  }

  const conflicts: CompanyProfile["conflicts"] = [];
  for (const { key, singleValue } of FACT_FIELDS) {
    if (!singleValue) continue;
    const distinct = [...new Map(facts[key].map((f) => [normalizeName(f.value), f.value])).values()];
    if (distinct.length > 1) conflicts.push({ field: key, values: distinct });
  }

  return { facts, relationships, conflicts, rejected };
}
