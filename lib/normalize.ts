/** Name normalisation for Amharic/English search and alias matching. */

const ETHIOPIC_FOLD: Record<string, string> = {
  // Common homophone folding so spelling variants still match.
  "ሀ": "ሀ", "ሐ": "ሀ", "ኀ": "ሀ",
  "ሠ": "ሰ", "ጸ": "ፀ",
  "ዐ": "አ",
};

export function foldEthiopic(s: string): string {
  return [...s].map((ch) => ETHIOPIC_FOLD[ch] ?? ch).join("");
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
