import type { FactField } from "./types";

export type Lang = "en" | "am";

export const FIELD_LABELS_AM: Record<FactField, string> = {
  overview: "ምን እንደሚሠራ",
  founded: "የተመሠረተበት ዘመን",
  headquarters: "ዋና መሥሪያ ቤት",
  ownership: "ባለቤትነት",
  parentGroup: "እናት ድርጅት / ግሩፕ",
  leaders: "አመራሮች",
  locations: "ቦታዎች / ቅርንጫፎች",
  sizeSignals: "የመጠን ምልክቶች (ቅርንጫፎች፣ ሰራተኞች፣ አቅም)",
  products: "ምርቶች እና አገልግሎቶች",
  news: "የቅርብ ጊዜ ዜናዎች",
  hiring: "የቅጥር ምልክቶች",
  expansion: "የማስፋፊያ ምልክቶች",
};

export const SECTOR_LABELS_AM: Record<string, string> = {
  "All sectors": "ሁሉም ዘርፎች",
  Beverages: "መጠጦች",
  "Cement & construction materials": "ሲሚንቶ እና የግንባታ ቁሳቁሶች",
  "Groups & manufacturing": "ግሩፖች እና ማምረቻ",
  Uncategorised: "ያልተመደበ",
};

export function translateSector(sector: string, lang: Lang): string {
  return lang === "am" ? (SECTOR_LABELS_AM[sector] ?? sector) : sector;
}

export const STRINGS = {
  brandSubtitle: { en: "Sourced profiles · የኢትዮጵያ ኩባንያዎች", am: "በማስረጃ የተደገፉ መረጃዎች · Ethiopia" },
  navSearch: { en: "Search", am: "ፍለጋ" },
  navCompare: { en: "Compare", am: "አወዳድር" },
  navGraph: { en: "Ownership map", am: "የባለቤትነት ካርታ" },
  navTracker: { en: "Tracker", am: "ክትትል" },
  navBuild: { en: "Build profile", am: "መረጃ ፍጠር" },

  footerTagline: {
    en: "Built from public sources only. Every fact links to its source and date. Gaps are marked “not found in public sources” rather than guessed. No private phone numbers or personal details are shown.",
    am: "ከሕዝብ ምንጮች ብቻ የተገነባ። እያንዳንዱ መረጃ ከምንጩ እና ከቀኑ ጋር ይገናኛል። የሌለ መረጃ ከመገመት ይልቅ «በሕዝብ ምንጮች ውስጥ አልተገኘም» ይላል። የግል ስልክ ቁጥር ወይም የግል መረጃ አይታይም።",
  },

  heroEyebrow: { en: "Company intelligence · Ethiopia", am: "የኩባንያ መረጃ · ኢትዮጵያ" },
  heroTitle1: { en: "Who owns it? What does it do?", am: "ባለቤቱ ማን ነው? ምን ይሠራል?" },
  heroTitle2: { en: "How big is it?", am: "መጠኑ ምን ያህል ነው?" },
  heroDesc: {
    en: "Proper profiles of Ethiopia’s traditional companies, built from public sources in Amharic and English. Every fact links to its source — and gaps say “not found”, never a guess.",
    am: "የኢትዮጵያ ባህላዊ ኩባንያዎችን ትክክለኛ መረጃ ከአማርኛ እና ከእንግሊዝኛ ሕዝባዊ ምንጮች ያግኙ። እያንዳንዱ መረጃ ከምንጩ ጋር ይገናኛል፤ ያልተገኘ መረጃ በግልጽ «አልተገኘም» ይላል።",
  },
  searchPlaceholder: {
    en: "Search a company — e.g. MIDROC, ሚድሮክ, Derba Cement…",
    am: "ኩባንያ ይፈልጉ — ለምሳሌ ሚድሮክ፣ MIDROC፣ ደርባ ሲሚንቶ…",
  },
  buildNewBtn: { en: "Build new profile", am: "አዲስ መረጃ ፍጠር" },
  statCompanies: { en: "companies profiled", am: "የተመዘገቡ ኩባንያዎች" },
  statSectors: { en: "sectors covered", am: "የተሸፈኑ ዘርፎች" },
  statFacts: { en: "sourced facts", am: "የተረጋገጡ መረጃዎች" },
  statFactsUnseeded: { en: "sourced facts until profiles are seeded", am: "መረጃዎች እስኪሰበሰቡ ድረስ" },
  statZeroHonestly: { en: "0 — honestly", am: "0 — በታማኝነት" },
  allCompanies: { en: "All companies", am: "ሁሉም ኩባንያዎች" },
  ofLabel: { en: "of", am: "ከ" },
  companiesWord: { en: "companies", am: "ኩባንያዎች" },
  notBuiltYet: {
    en: "Not built yet — facts will appear here once the pipeline runs (Gemini + Exa keys required).",
    am: "ገና አልተገነባም — የGemini እና Exa ቁልፎች ሲጨመሩ እውነተኛ መረጃዎች እዚህ ይታያሉ።",
  },
  sourcedFactsWord: { en: "sourced facts", am: "የተረጋገጡ መረጃዎች" },
  completeWord: { en: "complete", am: "የተሟላ" },
  supplierCheck: { en: "Supplier check", am: "የአቅራቢ ፍተሻ" },
  noProfileYet: { en: "No profile for", am: "እስካሁን መረጃ የለም ለ" },
  notFound: { en: "Not found in public sources.", am: "በሕዝብ ምንጮች ውስጥ አልተገኘም።" },
  notFoundShort: { en: "Not found", am: "አልተገኘም" },
  sourceWord: { en: "Source ↗", am: "ምንጭ ↗" },

  // Report & Trust Scorecard
  reportEyebrow: { en: "Supplier / counterparty check", am: "የአቅራቢ / ተጓዳኝ አካል ፍተሻ" },
  printPdf: { en: "Print / save PDF", am: "አትም / PDF አስቀምጥ" },
  exportJson: { en: "Export JSON", am: "JSON አውርድ" },
  exportCsv: { en: "Export CSV", am: "CSV አውርድ" },
  trustTitle: { en: "Source trust & freshness scorecard", am: "የምንጭ ታማኝነት እና ወቅታዊነት" },
  trustSubtitle: {
    en: "Computed strictly from retrieved sources, cross-domain corroboration, and dates — never guessed.",
    am: "ከተገኙ ምንጮች፣ ከብዙ ጎራ ማረጋገጫ እና ከቀን ብቻ የተሰላ — ያለ ግምት።",
  },
  trustStrong: { en: "Strong basis", am: "ጠንካራ መሠረት" },
  trustModerate: { en: "Moderate basis", am: "መካከለኛ መሠረት" },
  trustLimited: { en: "Limited basis", am: "ውስን መሠረት" },
  trustUnbuilt: { en: "Not yet built", am: "ገና አልተገነባም" },
  corroboratedFields: { en: "2+ source domains", am: "በ2+ ምንጮች የተረጋገጡ" },
  singleSourceFields: { en: "Single-source fields", am: "በአንድ ምንጭ ብቻ" },
  gapFields: { en: "Gaps (not found)", am: "ክፍተቶች (ያልተገኙ)" },
  freshRecent: { en: "Last 12 months", am: "ያለፉት 12 ወራት" },
  freshOlder: { en: "Older than 12m", am: "ከ12 ወር በፊት" },
  freshUnknown: { en: "Date unknown", am: "ቀኑ ያልታወቀ" },
  catOfficial: { en: "Official", am: "ይፋዊ" },
  catGovernment: { en: "Government", am: "መንግሥታዊ" },
  catNews: { en: "News & press", am: "ዜና እና ሚዲያ" },
  catReference: { en: "Reference", am: "ማጣቀሻ" },
  catOther: { en: "Other web", am: "ሌላ ድረ-ገጽ" },
  fullProfileQuotes: { en: "← Full profile with quotes", am: "← ሙሉ መረጃ ከጥቅሶች ጋር" },
  gapsAndLimits: { en: "Gaps & limits of this check", am: "የዚህ ፍተሻ ክፍተቶች እና ገደቦች" },
  ownersPartners: { en: "Owners, partners & parent groups", am: "ባለቤቶች፣ አጋሮች እና እናት ድርጅቶች" },

  // Live builder & Validator Audit
  buildEyebrow: { en: "Live builder", am: "ቀጥታ መረጃ ገንቢ" },
  buildTitle1: { en: "Build a new profile", am: "አዲስ መረጃ ፍጠር" },
  buildTitle2: { en: "live", am: "በቀጥታ" },
  buildDesc: {
    en: "Name any Ethiopian company. We search public sources in English and Amharic, extract facts with Gemini, then validate every fact against its source before showing it. About a minute. If something can’t be found, it says so.",
    am: "ማንኛውንም የኢትዮጵያ ኩባንያ ስም ያስገቡ። በእንግሊዝኛ እና በአማርኛ ሕዝባዊ ምንጮችን እንፈልጋለን፣ በGemini መረጃ እናወጣለን፣ ከዚያ እያንዳንዱን መረጃ ከምንጩ ጋር አረጋግጠን ብቻ እናሳያለን።",
  },
  buildPlaceholder: { en: "Company name — English or Amharic", am: "የኩባንያ ስም — በእንግሊዝኛ ወይም በአማርኛ" },
  buildCta: { en: "Build profile →", am: "መረጃ ፍጠር →" },
  buildingLabel: { en: "Building…", am: "በመገንባት ላይ…" },
  auditTitle: { en: "Live validator audit (anti-hallucination check)", am: "የማረጋገጫ ኦዲት (ውሸት መረጃ መከላከያ)" },
  auditDesc: {
    en: "Code — not the AI model — decides what gets saved. Facts without a supporting quote, citing an unretrieved URL, or from non-public sources are dropped here.",
    am: "የሚቀመጠውን መረጃ የሚወስነው ኮድ እንጂ AI አይደለም። ጥቅስ የሌላቸው፣ ያልተገኘ አድራሻ የሚጠቅሱ ወይም የግል ምንጮች እዚህ ይጣላሉ።",
  },
  auditSources: { en: "Sources retrieved", am: "የተገኙ ምንጮች" },
  auditAccepted: { en: "Facts accepted", am: "የተቀበሉ መረጃዎች" },
  auditRejected: { en: "Facts rejected", am: "የተጣሉ መረጃዎች" },
  auditConflicts: { en: "Conflicts flagged", am: "የተገኙ ልዩነቶች" },
  auditNoRejects: {
    en: "Every extracted candidate passed validation (quote, retrieved URL, public source checks).",
    am: "ሁሉም የተገኙ መረጃዎች የማረጋገጫ ፍተሻውን (ጥቅስ፣ ምንጭ አድራሻ፣ ሕዝባዊ ምንጭ) አልፈዋል።",
  },
  auditRejectedList: { en: "Rejected candidates (never shown on profile)", am: "የተጣሉ መረጃዎች (በገጹ ላይ አይታዩም)" },
  historyTitle: { en: "PostgreSQL build history", am: "የPostgreSQL ግንባታ ታሪክ" },
  historyEmpty: {
    en: "No build runs recorded in PostgreSQL yet. Once API keys are set, every live build and seed run is logged here with accepted/rejected counts.",
    am: "በPostgreSQL ውስጥ ገና የግንባታ ታሪክ የለም። የAPI ቁልፎች ሲጨመሩ እያንዳንዱ ግንባታ እዚህ ይመዘገባል።",
  },
  historyCompany: { en: "Company", am: "ኩባንያ" },
  historyStatus: { en: "Status", am: "ሁኔታ" },
  historyAccepted: { en: "Accepted", am: "ተቀባይነት" },
  historyRejected: { en: "Rejected", am: "የተጣሉ" },
  historySources: { en: "Sources", am: "ምንጮች" },
  historyWhen: { en: "Started", am: "የተጀመረበት" },

  // Compare, Graph, Tracker
  compareEyebrow: { en: "Side by side", am: "ጎን ለጎን" },
  compareTitle: { en: "Sector comparison", am: "የዘርፍ ንጽጽር" },
  graphEyebrow: { en: "Relationships", am: "ግንኙነቶች" },
  graphTitle: { en: "Ownership & partner map", am: "የባለቤትነት እና አጋርነት ካርታ" },
  trackerEyebrow: { en: "Signals", am: "ምልክቶች" },
  trackerTitle: { en: "News, hiring & expansion tracker", am: "የዜና፣ ቅጥር እና ማስፋፊያ ክትትል" },
  buildLiveCta: { en: "Build a profile live →", am: "በቀጥታ መረጃ ፍጠር →" },
} as const;

export type StringKey = keyof typeof STRINGS;

export function t(key: StringKey, lang: Lang): string {
  return STRINGS[key][lang];
}
