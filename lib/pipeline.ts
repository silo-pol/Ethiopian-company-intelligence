import { retrieveSources, searchProviderLabel } from "./search";
import { extractWithGemini } from "./gemini";
import { validateExtraction } from "./validate";
import { slugify, stripPersonalDetails } from "./normalize";
import { factCount, type CompanyProfile } from "./types";
import { configStatus, findByName, saveProfile } from "./store";

export type ProgressFn = (step: string, detail?: string) => void;

export interface BuildInput {
  name: string;
  amharicName?: string;
  aliases?: string[];
  sector?: string;
  slug?: string;
}

/**
 * Retrieval-grounded profile builder.
 * normalise -> search (EN+AM) -> fetch public sources -> Gemini extraction
 * -> code validation -> save. The LLM never writes from memory.
 */
export async function buildProfile(input: BuildInput, onProgress: ProgressFn): Promise<CompanyProfile> {
  const { geminiConfigured, geminiModel, searchProvider } = configStatus();
  if (!geminiConfigured) {
    throw new Error(
      "Setup needed: GEMINI_API_KEY not configured. Copy .env.example to .env.local, add your Gemini key, and restart. " +
        "Also add EXA_API_KEY (free key at dashboard.exa.ai) for web search. No profile was faked.",
    );
  }

  const name = input.name.trim();
  if (name.length < 2) throw new Error("Please enter a company name.");
  const existing = findByName(name);
  const amharicName = input.amharicName ?? existing?.amharicName ?? "";
  const aliases = input.aliases ?? existing?.aliases ?? [];

  onProgress("Normalising name and aliases", [name, amharicName, ...aliases].filter(Boolean).join(" · ") + ` · ${searchProviderLabel(searchProvider)}`);
  const sources = await retrieveSources(
    name,
    amharicName,
    aliases,
    {
      exaApiKey: process.env.EXA_API_KEY,
      tavilyApiKey: process.env.TAVILY_API_KEY,
      exaSearchType: process.env.EXA_SEARCH_TYPE,
    },
    (m) => onProgress("Searching public sources", m),
  );
  onProgress("Sources retrieved", `${sources.length} public pages. Extracting facts with Gemini (${geminiModel})…`);

  const raw = await extractWithGemini(name, sources, process.env.GEMINI_API_KEY!, geminiModel);
  onProgress("Validating every fact", "Checking quotes, source URLs, conflicts and personal details…");

  const { facts, relationships, conflicts, rejected } = validateExtraction(
    raw,
    sources.map((s) => s.url),
  );

  const profile: CompanyProfile = {
    slug: input.slug ?? existing?.slug ?? slugify(name),
    name: existing?.name ?? name,
    amharicName: amharicName || stripPersonalDetails(raw.amharicName ?? ""),
    aliases: [...new Set([...aliases, ...(raw.aliases ?? []).map((a) => stripPersonalDetails(a))])].filter(Boolean),
    sector: input.sector ?? existing?.sector ?? stripPersonalDetails(raw.sector ?? "") ?? "Uncategorised",
    facts,
    relationships,
    conflicts,
    sourcesUsed: sources.map((s) => ({ url: s.url, title: s.title, date: s.date })),
    builtAt: new Date().toISOString(),
    status: "built",
    notes: [
      ...(rejected.length
        ? [`${rejected.length} extracted fact(s) were rejected by validation (no quote, unknown source, or non-public source) and are not shown.`]
        : []),
      ...(conflicts.length ? ["Some sources disagree — conflicting values are shown side by side."] : []),
    ],
  };
  if (!profile.sector) profile.sector = "Uncategorised";
  if (factCount(profile) === 0) profile.status = "partial";

  saveProfile(profile);
  onProgress(
    "Done",
    `${factCount(profile)} sourced facts from ${sources.length} sources. Gaps are marked “not found”, never guessed.`,
  );
  return profile;
}
