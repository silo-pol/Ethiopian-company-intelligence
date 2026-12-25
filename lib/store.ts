import fs from "node:fs";
import path from "node:path";
import { SEED_COMPANIES } from "./seed";
import { emptyFacts, type CompanyProfile } from "./types";
import { matchesQuery, normalizeName } from "./normalize";
import {
  deleteProfileFromDb,
  ensureDbInitialized,
  getDatabaseHealth,
  getDatabaseUrl,
  loadProfilesFromDb,
  saveProfileToDb,
} from "./db";

/**
 * Profile storage backed by PostgreSQL when DATABASE_URL is configured.
 * If DATABASE_URL is absent or unreachable, falls back gracefully to
 * data/profiles.json + data/generated-profiles.json + in-memory cache so
 * the app always shows honest states rather than crashing or faking data.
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

export function makeSeedProfile(seed: {
  slug: string;
  name: string;
  amharicName?: string;
  aliases?: string[];
  sector?: string;
}): CompanyProfile {
  return {
    slug: seed.slug,
    name: seed.name,
    amharicName: seed.amharicName ?? "",
    aliases: seed.aliases ?? [],
    sector: seed.sector || "Uncategorised",
    facts: emptyFacts(),
    relationships: [],
    conflicts: [],
    sourcesUsed: [],
    builtAt: null,
    status: "seed",
    notes: [
      "Profile not built yet. Add GEMINI_API_KEY + EXA_API_KEY and run `npm run seed:profiles`, or use “Build new profile”.",
    ],
  };
}

function getAllProfilesFromFiles(): CompanyProfile[] {
  const fromSeedFile = readJson("profiles.json");
  const fromGenerated = readJson("generated-profiles.json");
  const bySlug = new Map<string, CompanyProfile>();

  for (const seed of SEED_COMPANIES) {
    bySlug.set(seed.slug, fromSeedFile[seed.slug] ?? makeSeedProfile(seed));
  }
  for (const [slug, p] of Object.entries(fromSeedFile)) if (!bySlug.has(slug)) bySlug.set(slug, p);
  for (const [slug, p] of Object.entries(fromGenerated)) bySlug.set(slug, p);
  for (const [slug, p] of memoryCache) bySlug.set(slug, p);
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getAllProfiles(filters?: {
  query?: string;
  sector?: string;
}): Promise<CompanyProfile[]> {
  let profiles: CompanyProfile[];
  if (getDatabaseUrl()) {
    try {
      await ensureDbInitialized();
      profiles = await loadProfilesFromDb();
    } catch (err) {
      console.error("[store] PostgreSQL read failed, falling back to files:", err instanceof Error ? err.message : err);
      profiles = getAllProfilesFromFiles();
    }
  } else {
    profiles = getAllProfilesFromFiles();
  }

  const sector = filters?.sector?.trim();
  const query = filters?.query?.trim() ?? "";
  return profiles.filter(
    (c) =>
      (!sector || sector === "All sectors" || c.sector === sector) &&
      (!query || matchesQuery(query, [c.name, c.amharicName, c.sector, ...c.aliases])),
  );
}

export async function getProfile(slug: string): Promise<CompanyProfile | null> {
  if (getDatabaseUrl()) {
    try {
      await ensureDbInitialized();
      const rows = await loadProfilesFromDb(slug);
      return rows[0] ?? null;
    } catch (err) {
      console.error("[store] PostgreSQL read failed, falling back to files:", err instanceof Error ? err.message : err);
    }
  }
  return getAllProfilesFromFiles().find((p) => p.slug === slug) ?? null;
}

export async function findByName(name: string): Promise<CompanyProfile | null> {
  const q = normalizeName(name);
  const all = await getAllProfiles();
  return (
    all.find(
      (p) =>
        normalizeName(p.name) === q ||
        normalizeName(p.amharicName) === q ||
        p.aliases.some((a) => normalizeName(a) === q),
    ) ?? null
  );
}

export async function saveProfile(profile: CompanyProfile): Promise<void> {
  memoryCache.set(profile.slug, profile);

  if (getDatabaseUrl()) {
    await ensureDbInitialized();
    await saveProfileToDb(profile);
  }

  // Keep JSON snapshot best-effort for offline/fallback compatibility.
  try {
    const file = path.join(DATA_DIR, "generated-profiles.json");
    const existing = readJson("generated-profiles.json");
    existing[profile.slug] = profile;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(existing, null, 2));
  } catch {
    // Read-only filesystem (e.g. serverless): PostgreSQL + in-memory cache still serve it.
  }
}

export async function deleteProfile(slug: string): Promise<boolean> {
  const existedInMemory = memoryCache.delete(slug);
  let deletedFromDb = false;

  if (getDatabaseUrl()) {
    await ensureDbInitialized();
    deletedFromDb = await deleteProfileFromDb(slug);
  }

  let deletedFromFile = false;
  try {
    const file = path.join(DATA_DIR, "generated-profiles.json");
    const existing = readJson("generated-profiles.json");
    if (slug in existing) {
      delete existing[slug];
      fs.writeFileSync(file, JSON.stringify(existing, null, 2));
      deletedFromFile = true;
    }
  } catch {
    // Ignore read-only filesystem errors.
  }

  return deletedFromDb || deletedFromFile || existedInMemory;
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
    geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    addisAiConfigured: Boolean(process.env.ADDIS_API_KEY?.trim()),
    databaseConfigured: Boolean(getDatabaseUrl()),
    databaseProvider: "postgresql" as const,
  };
}

export { getDatabaseHealth };
