import { normalizeName } from "./normalize";
import { factCount, type CompanyProfile } from "./types";

export interface SuggestedLink {
  href: string;
  label: string;
  kind: "profile" | "compare" | "sector" | "graph" | "tracker" | "build" | "report";
}

export interface AssistantContext {
  contextSummary: string;
  matchedCompanies: { slug: string; name: string; amharicName: string; sector: string }[];
  suggestedLinks: SuggestedLink[];
}

const SECTOR_KEYWORDS: Record<string, string[]> = {
  Beverages: ["beverage", "beer", "brewery", "soft drink", "መጠጥ", "ቢራ"],
  "Cement & construction materials": ["cement", "construction", "ሲሚንቶ", "ግንባታ"],
  "Groups & manufacturing": ["group", "holding", "manufacturing", "soap", "detergent", "ግሩፕ", "ማምረቻ", "ሳሙና"],
};

function findMentionedCompanies(query: string, companies: CompanyProfile[]): CompanyProfile[] {
  const nq = normalizeName(query);
  if (!nq) return [];
  const rawLower = query.toLowerCase();

  return companies.filter((c) => {
    const candidates = [c.name, c.amharicName, ...c.aliases].filter(Boolean);
    return candidates.some((cand) => {
      const nc = normalizeName(cand);
      if (nc.length >= 3 && (nq.includes(nc) || rawLower.includes(cand.toLowerCase()))) return true;
      // Match meaningful first token for well-known names (e.g. "MIDROC", "Dashen", "Heineken", "ሚድሮክ", "ዳሽን", "ሄይነከን")
      const first = nc.split(" ")[0];
      return Boolean(first && first.length >= 4 && nq.includes(first));
    });
  });
}

function summarizeCompanyForPrompt(c: CompanyProfile): string {
  const facts = factCount(c);
  if (facts === 0) {
    return [
      `COMPANY: ${c.name}${c.amharicName ? ` (${c.amharicName})` : ""}`,
      `  Sector: ${c.sector} | Status: not built yet (0 sourced facts — DO NOT invent ownership, products, or leaders).`,
    ].join("\n");
  }
  const lines = [
    `COMPANY: ${c.name}${c.amharicName ? ` (${c.amharicName})` : ""} | Sector: ${c.sector} | Sourced facts: ${facts}`,
  ];
  const pushField = (label: string, key: keyof CompanyProfile["facts"]) => {
    const vals = c.facts[key].slice(0, 3).map((f) => `${f.value} [${f.sourceDate}]`);
    if (vals.length) lines.push(`  ${label}: ${vals.join("; ")}`);
  };
  pushField("Overview", "overview");
  pushField("Founded", "founded");
  pushField("HQ", "headquarters");
  pushField("Ownership", "ownership");
  pushField("Parent Group", "parentGroup");
  pushField("Leaders", "leaders");
  pushField("Size", "sizeSignals");
  pushField("Products", "products");
  if (c.relationships.length > 0) {
    lines.push(
      `  Relationships: ${c.relationships
        .slice(0, 5)
        .map((r) => `${r.relationType} -> ${r.relatedName} (${r.fact.sourceDate})`)
        .join("; ")}`,
    );
  }
  if (c.conflicts.length > 0) {
    lines.push(`  Conflicts flagged: ${c.conflicts.map((x) => `${x.field}: ${x.values.join(" vs ")}`).join(" | ")}`);
  }
  return lines.join("\n");
}

/**
 * Builds strictly real, source-grounded context and deterministic navigation
 * links for Addis AI. Pure function — easy to unit-test.
 */
export function buildAssistantContext(
  query: string,
  companies: CompanyProfile[],
  lang: "en" | "am",
): AssistantContext {
  const mentioned = findMentionedCompanies(query, companies);
  const lower = query.toLowerCase();

  const matchedSectors = Object.entries(SECTOR_KEYWORDS)
    .filter(([, kws]) => kws.some((k) => lower.includes(k)))
    .map(([sector]) => sector);

  const wantsCompare = /compare|vs|versus|አነጻጽር|አወዳድር|ንጽጽር/i.test(query);
  const wantsGraph = /owner|ownership|parent|group|partner|relationship|ባለቤት|ግሩፕ|ትስስር|ካርታ/i.test(query);
  const wantsTracker = /news|hiring|job|expansion|recent|ዜና|ቅጥር|ማስፋፊያ|አዲስ/i.test(query);

  const suggestedLinks: SuggestedLink[] = [];
  const seenHref = new Set<string>();
  const addLink = (link: SuggestedLink) => {
    if (seenHref.has(link.href)) return;
    seenHref.add(link.href);
    suggestedLinks.push(link);
  };

  for (const c of mentioned.slice(0, 3)) {
    addLink({
      href: `/companies/${c.slug}`,
      label: lang === "am" ? `${c.amharicName || c.name} መረጃ` : `${c.name} profile`,
      kind: "profile",
    });
  }
  if (wantsCompare) {
    const sector = mentioned[0]?.sector ?? matchedSectors[0];
    addLink({
      href: sector ? `/compare?sector=${encodeURIComponent(sector)}` : "/compare",
      label: lang === "am" ? "ኩባንያዎችን አወዳድር" : "Compare companies",
      kind: "compare",
    });
  }
  for (const sec of matchedSectors.slice(0, 2)) {
    addLink({
      href: `/discover?sector=${encodeURIComponent(sec)}`,
      label: lang === "am" ? `${sec} ዘርፍ` : `Explore ${sec}`,
      kind: "sector",
    });
  }
  if (wantsGraph) {
    addLink({
      href: "/graph",
      label: lang === "am" ? "የባለቤትነት ካርታ" : "Ownership network",
      kind: "graph",
    });
  }
  if (wantsTracker) {
    addLink({
      href: "/tracker",
      label: lang === "am" ? "የንግድ ክትትል" : "Business tracker",
      kind: "tracker",
    });
  }
  if (mentioned.length === 1 && factCount(mentioned[0]) === 0) {
    addLink({
      href: `/build?name=${encodeURIComponent(mentioned[0].name)}`,
      label: lang === "am" ? `${mentioned[0].name} መረጃ ፍጠር` : `Build ${mentioned[0].name} live`,
      kind: "build",
    });
  }
  if (suggestedLinks.length === 0) {
    addLink({
      href: "/discover",
      label: lang === "am" ? "ኩባንያዎችን አግኝ" : "Discover companies",
      kind: "sector",
    });
  }

  // Always include compact directory listing + detailed blocks for mentioned companies (or sector matches).
  const directoryList = companies
    .map(
      (c) =>
        `- ${c.name}${c.amharicName ? ` (${c.amharicName})` : ""} | ${c.sector} | facts: ${factCount(c)}`,
    )
    .join("\n");

  const detailTargets =
    mentioned.length > 0
      ? mentioned.slice(0, 4)
      : matchedSectors.length > 0
        ? companies.filter((c) => matchedSectors.includes(c.sector)).slice(0, 4)
        : [];

  const detailBlock = detailTargets.map(summarizeCompanyForPrompt).join("\n\n");

  const contextSummary = [
    `TOTAL COMPANIES IN DIRECTORY: ${companies.length}`,
    `DIRECTORY:\n${directoryList}`,
    detailBlock ? `\nRELEVANT COMPANY RECORDS:\n${detailBlock}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    contextSummary,
    matchedCompanies: mentioned.map((c) => ({
      slug: c.slug,
      name: c.name,
      amharicName: c.amharicName,
      sector: c.sector,
    })),
    suggestedLinks: suggestedLinks.slice(0, 5),
  };
}

/** Detect Ethiopic script presence so replies automatically match spoken/typed language. */
export function detectLanguage(text: string, fallback: "en" | "am" = "am"): "en" | "am" {
  if (/[\u1200-\u137F]/.test(text)) return "am";
  if (/[A-Za-z]{2,}/.test(text)) return "en";
  return fallback;
}
