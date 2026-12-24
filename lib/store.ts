import fs from "node:fs";
import path from "node:path";
import { SEED_COMPANIES } from "./seed";
import { emptyFacts, type CompanyProfile } from "./types";
import { normalizeName } from "./normalize";

/**
 * Profile storage, simplest thing that works in two days:
 * - data/profiles.json  : written by `npm run seed:profiles`, committed by the team.
 * - data/generated-profiles.json : live-built profiles cached at runtime
 *   (best-effort; on read-only/serverless hosts the in-memory cache still works
 *   for the session, and the profile is returned to the user regardless).
 */

const DATA_DIR = path.join(process.cwd(), "data");
const memoryCache = new Map<string, CompanyProfile>();

function readJson(file: string): Record<string, CompanyProfile> {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8"));
  } catch {
    return {};
  }
}

function seedProfile(slug: string): CompanyProfile | null {
  const seed = SEED_COMPANIES.find((c) => c.slug === slug);
  if (!seed) return null;
  return {
    ...seed,
    facts: emptyFacts(),
    relationships: [],
    conflicts: [],
    sourcesUsed: [],
    builtAt: null,
    status: "seed",
    notes: ["Profile not built yet. Add GEMINI_API_KEY + EXA_API_KEY and run `npm run seed:profiles`, or use “Build new profile”."],
  };
}

export function getAllProfiles(): CompanyProfile[] {
  const fromSeedFile = readJson("profiles.json");
  const fromGenerated = readJson("generated-profiles.json");
  const bySlug = new Map<string, CompanyProfile>();

  for (const seed of SEED_COMPANIES) {
    bySlug.set(seed.slug, fromSeedFile[seed.slug] ?? seedProfile(seed.slug)!);
  }
  for (const [slug, p] of Object.entries(fromSeedFile)) if (!bySlug.has(slug)) bySlug.set(slug, p);
  for (const [slug, p] of Object.entries(fromGenerated)) bySlug.set(slug, p);
  for (const [slug, p] of memoryCache) bySlug.set(slug, p);
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function getProfile(slug: string): CompanyProfile | null {
  return getAllProfiles().find((p) => p.slug === slug) ?? null;
}

export function findByName(name: string): CompanyProfile | null {
  const q = normalizeName(name);
  return (
    getAllProfiles().find(
      (p) =>
        normalizeName(p.name) === q ||
        normalizeName(p.amharicName) === q ||
        p.aliases.some((a) => normalizeName(a) === q),
    ) ?? null
  );
}

export function saveProfile(profile: CompanyProfile): void {
  memoryCache.set(profile.slug, profile);
  try {
    const file = path.join(DATA_DIR, "generated-profiles.json");
    const existing = readJson("generated-profiles.json");
    existing[profile.slug] = profile;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(existing, null, 2));
  } catch {
    // Read-only filesystem (e.g. serverless): in-memory cache above still serves it.
  }
}

export function configStatus() {
  const exaConfigured = Boolean(process.env.EXA_API_KEY?.trim());
  const tavilyKeyConfigured = Boolean(process.env.TAVILY_API_KEY?.trim());
  return {
    // Primary search provider: Exa when EXA_API_KEY is set, else Tavily
    // with key, else Tavily keyless (rate-limited last resort).
    searchProvider: exaConfigured
      ? ("exa" as const)
      : tavilyKeyConfigured
        ? ("tavily-key" as const)
        : ("tavily-keyless" as const),
    exaConfigured,
    exaSearchType: process.env.EXA_SEARCH_TYPE?.trim() || "auto",
    // Back-compat fields.
    tavilyConfigured: tavilyKeyConfigured,
    tavilyKeyConfigured,
    tavilyMode: tavilyKeyConfigured ? ("api-key" as const) : ("keyless" as const),
    tavilySearchAvailable: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  };
}
