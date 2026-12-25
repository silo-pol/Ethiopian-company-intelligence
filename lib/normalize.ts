/** Name normalisation for Amharic/English search and alias matching. */

const ETHIOPIC_FOLD: Record<string, string> = {
  // Common homophone folding across all 7 orders + labialized variants so spelling variants still match.
  // In modern Amharic, 1st- and 4th-order H/A forms (ሀ/ሃ/ሐ/ሓ/ኀ/ኃ and አ/ኣ/ዐ/ዓ) are also homophones.
  // ሐ / ኀ / ሃ -> ሀ
  "ሃ": "ሀ",
  "ሐ": "ሀ", "ሑ": "ሁ", "ሒ": "ሂ", "ሓ": "ሀ", "ሔ": "ሄ", "ሕ": "ህ", "ሖ": "ሆ", "ሗ": "ኋ",
  "ኀ": "ሀ", "ኁ": "ሁ", "ኂ": "ሂ", "ኃ": "ሀ", "ኄ": "ሄ", "ኅ": "ህ", "ኆ": "ሆ",
  // ሠ -> ሰ
  "ሠ": "ሰ", "ሡ": "ሱ", "ሢ": "ሲ", "ሣ": "ሳ", "ሤ": "ሴ", "ሥ": "ስ", "ሦ": "ሶ", "ሧ": "ሷ",
  // ዐ / ኣ -> አ
  "ኣ": "አ",
  "ዐ": "አ", "ዑ": "ኡ", "ዒ": "ኢ", "ዓ": "አ", "ዔ": "ኤ", "ዕ": "እ", "ዖ": "ኦ",
  // ጸ -> ፀ
  "ጸ": "ፀ", "ጹ": "ፁ", "ጺ": "ፂ", "ጻ": "ፃ", "ጼ": "ፄ", "ጽ": "ፅ", "ጾ": "ፆ", "ጿ": "ፇ",
};

export function foldEthiopic(s: string): string {
  return [...s].map((ch) => ETHIOPIC_FOLD[ch] ?? ch).join("");
}

/**
 * Normalise text for strict quote-in-source verification.
 * Tolerates ONLY whitespace, punctuation, case, NFKC form, and Ethiopic homophones.
 * Does NOT strip words or legal suffixes (unlike normalizeName).
 */
export function normalizeForQuoteMatch(s: string): string {
  return foldEthiopic(s.normalize("NFKC").toLowerCase())
    .replace(/[\p{P}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeName(s: string): string {
  return foldEthiopic(s.normalize("NFKC").toLowerCase())
    .replace(/\b(s\.c\.|p\.l\.c\.|co\.|ltd\.)/g, " ")
    .replace(/[.,'’"()\-_/&]/g, " ")
    .replace(/\b(plc|sc|share company|private limited company|company|co|ltd)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(s: string): string {
  const base = normalizeName(s).replace(/[^a-z0-9\u1200-\u137f ]/g, "").replace(/\s+/g, "-");
  return base || "company";
}

export function matchesQuery(query: string, fields: string[]): boolean {
  const q = normalizeName(query);
  if (!q) return true;
  return fields.some((f) => {
    const n = normalizeName(f);
    return n.includes(q) || q.split(" ").every((w) => n.includes(w));
  });
}

/** Strip phone numbers and personal contact details from extracted text. */
export function stripPersonalDetails(text: string): string {
  return text
    .replace(/(\+?251|0)[\s-]?\d[\d\s-]{7,12}\d/g, "[removed]")
    .replace(/\b\d{3}[\s-]\d{3}[\s-]\d{4}\b/g, "[removed]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[removed]")
    .replace(/\s{2,}/g, " ")
    .trim();
}
