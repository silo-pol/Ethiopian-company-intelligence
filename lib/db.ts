import fs from "node:fs";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
import { SEED_COMPANIES } from "./seed";
import {
  FACT_FIELDS,
  emptyFacts,
  type CompanyProfile,
  type Fact,
  type FactField,
  type Relationship,
} from "./types";
import type { ValidationReasonStat } from "./trust";

const DEFAULT_NOTE =
  "Profile not built yet. Add GEMINI_API_KEY + EXA_API_KEY and run `npm run seed:profiles`, or use “Build new profile”.";

const globalForDb = globalThis as unknown as {
  __eciPgPool?: Pool;
  __eciDbInitPromise?: Promise<void>;
  __eciDbInitKey?: string;
};

export function getDatabaseUrl(): string | null {
  const url = process.env.DATABASE_URL?.trim();
  return url ? url : null;
}

export function getPool(): Pool | null {
  const connectionString = getDatabaseUrl();
  if (!connectionString) return null;
  if (!globalForDb.__eciPgPool) {
    globalForDb.__eciPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return globalForDb.__eciPgPool;
}

function safeDatabaseLabel(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.pathname.replace(/^\//, "") || "postgres";
  } catch {
    return null;
  }
}

export function readSchemaSql(): string {
  return fs.readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8");
}

function readJsonFile(file: string): Record<string, CompanyProfile> {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", file), "utf8"));
  } catch {
    return {};
  }
}

export async function upsertProfileWithClient(
  client: PoolClient,
  profile: CompanyProfile,
): Promise<void> {
  await client.query(
    `INSERT INTO companies (slug, name, amharic_name, aliases, sector, status, built_at, notes, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
     ON CONFLICT (slug) DO UPDATE SET
       name = EXCLUDED.name,
       amharic_name = EXCLUDED.amharic_name,
       aliases = EXCLUDED.aliases,
       sector = EXCLUDED.sector,
       status = EXCLUDED.status,
       built_at = EXCLUDED.built_at,
       notes = EXCLUDED.notes,
       updated_at = NOW()`,
    [
      profile.slug,
      profile.name,
      profile.amharicName ?? "",
      profile.aliases ?? [],
      profile.sector || "Uncategorised",
      profile.status,
      profile.builtAt,
      profile.notes ?? [],
    ],
  );

  await client.query("DELETE FROM facts WHERE company_slug = $1", [profile.slug]);
  await client.query("DELETE FROM relationships WHERE company_slug = $1", [profile.slug]);
  await client.query("DELETE FROM conflicts WHERE company_slug = $1", [profile.slug]);
  await client.query("DELETE FROM sources_used WHERE company_slug = $1", [profile.slug]);

  for (const fieldDef of FACT_FIELDS) {
    const items = profile.facts[fieldDef.key] ?? [];
    for (let i = 0; i < items.length; i++) {
      const f = items[i];
      await client.query(
        `INSERT INTO facts (company_slug, field, value, source_url, source_date, quote, confidence, position)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [profile.slug, fieldDef.key, f.value, f.sourceUrl, f.sourceDate || "unknown", f.quote, f.confidence, i],
      );
    }
  }

  for (let i = 0; i < (profile.relationships ?? []).length; i++) {
    const r = profile.relationships[i];
    await client.query(
      `INSERT INTO relationships
        (company_slug, related_name, relation_type, value, source_url, source_date, quote, confidence, position)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        profile.slug,
        r.relatedName,
        r.relationType,
        r.fact.value,
        r.fact.sourceUrl,
        r.fact.sourceDate || "unknown",
        r.fact.quote,
        r.fact.confidence,
        i,
      ],
    );
  }

  for (let i = 0; i < (profile.conflicts ?? []).length; i++) {
    const c = profile.conflicts[i];
    await client.query(
      `INSERT INTO conflicts (company_slug, field, values, position)
       VALUES ($1, $2, $3, $4)`,
      [profile.slug, c.field, c.values, i],
    );
  }

  for (let i = 0; i < (profile.sourcesUsed ?? []).length; i++) {
    const s = profile.sourcesUsed[i];
    await client.query(
      `INSERT INTO sources_used (company_slug, url, title, source_date, position)
       VALUES ($1, $2, $3, $4, $5)`,
      [profile.slug, s.url, s.title, s.date || "unknown", i],
    );
  }
}

async function runInit(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(readSchemaSql());
    // Idempotent column migrations for existing databases.
    await client.query("ALTER TABLE build_logs ADD COLUMN IF NOT EXISTS rejected_count INT NOT NULL DEFAULT 0");
    await client.query("ALTER TABLE build_logs ADD COLUMN IF NOT EXISTS conflicts_count INT NOT NULL DEFAULT 0");
    await client.query("ALTER TABLE build_logs ADD COLUMN IF NOT EXISTS validation_summary JSONB NOT NULL DEFAULT '[]'::jsonb");

    // Ensure the 12 starter company identities exist (no fake facts).
    for (const seed of SEED_COMPANIES) {
      await client.query(
        `INSERT INTO companies (slug, name, amharic_name, aliases, sector, status, built_at, notes)
         VALUES ($1, $2, $3, $4, $5, 'seed', NULL, $6)
         ON CONFLICT (slug) DO NOTHING`,
        [seed.slug, seed.name, seed.amharicName, seed.aliases, seed.sector, [DEFAULT_NOTE]],
      );
    }

    // Import any already-built profiles from data/profiles.json or data/generated-profiles.json
    // if the company is missing or still an unbuilt seed row.
    const existingRes = await client.query<{ slug: string; status: string }>(
      "SELECT slug, status FROM companies",
    );
    const existingStatus = new Map(existingRes.rows.map((r) => [r.slug, r.status]));
    const imported = {
      ...readJsonFile("profiles.json"),
      ...readJsonFile("generated-profiles.json"),
    };
    for (const [slug, profile] of Object.entries(imported)) {
      if (!profile || !profile.name) continue;
      const cur = existingStatus.get(slug);
      if (!cur || (cur === "seed" && profile.status !== "seed")) {
        await upsertProfileWithClient(client, { ...profile, slug });
        existingStatus.set(slug, profile.status);
      }
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function ensureDbInitialized(): Promise<boolean> {
  const url = getDatabaseUrl();
  if (!url) return false;
  const pool = getPool();
  if (!pool) return false;

  if (!globalForDb.__eciDbInitPromise || globalForDb.__eciDbInitKey !== url) {
    globalForDb.__eciDbInitKey = url;
    globalForDb.__eciDbInitPromise = runInit(pool).catch((err) => {
      globalForDb.__eciDbInitPromise = undefined;
      throw err;
    });
  }
  await globalForDb.__eciDbInitPromise;
  return true;
}

export async function forceDbInit(): Promise<void> {
  const pool = getPool();
  if (!pool) {
    throw new Error("DATABASE_URL is not configured. Add it to .env.local and try again.");
  }
  await runInit(pool);
  globalForDb.__eciDbInitKey = getDatabaseUrl() ?? undefined;
  globalForDb.__eciDbInitPromise = Promise.resolve();
}

export interface DbCompanyRow {
  slug: string;
  name: string;
  amharic_name: string;
  aliases: string[];
  sector: string;
  status: "seed" | "built" | "partial";
  built_at: Date | string | null;
  notes: string[];
}

export interface DbFactRow {
  company_slug: string;
  field: string;
  value: string;
  source_url: string;
  source_date: string;
  quote: string;
  confidence: Fact["confidence"];
  position: number;
}

export interface DbRelationshipRow {
  company_slug: string;
  related_name: string;
  relation_type: Relationship["relationType"];
  value: string;
  source_url: string;
  source_date: string;
  quote: string;
  confidence: Fact["confidence"];
  position: number;
}

export interface DbConflictRow {
  company_slug: string;
  field: string;
  values: string[];
  position: number;
}

export interface DbSourceRow {
  company_slug: string;
  url: string;
  title: string;
  source_date: string;
  position: number;
}

const VALID_FIELDS = new Set<string>(FACT_FIELDS.map((f) => f.key));

export async function loadProfilesFromDb(slug?: string): Promise<CompanyProfile[]> {
  const pool = getPool();
  if (!pool) return [];

  const params = slug ? [slug] : [];
  const where = slug ? "WHERE slug = $1" : "";
  const childWhere = slug ? "WHERE company_slug = $1" : "";

  const [companiesRes, factsRes, relsRes, conflictsRes, sourcesRes] = await Promise.all([
    pool.query<DbCompanyRow>(
      `SELECT slug, name, amharic_name, aliases, sector, status, built_at, notes
       FROM companies ${where}
       ORDER BY name ASC`,
      params,
    ),
    pool.query<DbFactRow>(
      `SELECT company_slug, field, value, source_url, source_date, quote, confidence, position
       FROM facts ${childWhere}
       ORDER BY position ASC, id ASC`,
      params,
    ),
    pool.query<DbRelationshipRow>(
      `SELECT company_slug, related_name, relation_type, value, source_url, source_date, quote, confidence, position
       FROM relationships ${childWhere}
       ORDER BY position ASC, id ASC`,
      params,
    ),
    pool.query<DbConflictRow>(
      `SELECT company_slug, field, values, position
       FROM conflicts ${childWhere}
       ORDER BY position ASC, id ASC`,
      params,
    ),
    pool.query<DbSourceRow>(
      `SELECT company_slug, url, title, source_date, position
       FROM sources_used ${childWhere}
       ORDER BY position ASC, id ASC`,
      params,
    ),
  ]);

  const bySlug = new Map<string, CompanyProfile>();
  for (const row of companiesRes.rows) {
    bySlug.set(row.slug, {
      slug: row.slug,
      name: row.name,
      amharicName: row.amharic_name ?? "",
      aliases: row.aliases ?? [],
      sector: row.sector,
      facts: emptyFacts(),
      relationships: [],
      conflicts: [],
      sourcesUsed: [],
      builtAt:
        row.built_at instanceof Date
          ? row.built_at.toISOString()
          : row.built_at ?? null,
      status: row.status,
      notes: row.notes ?? [],
    });
  }

  for (const f of factsRes.rows) {
    const p = bySlug.get(f.company_slug);
    if (!p || !VALID_FIELDS.has(f.field)) continue;
    p.facts[f.field as FactField].push({
      value: f.value,
      sourceUrl: f.source_url,
      sourceDate: f.source_date,
      quote: f.quote,
      confidence: f.confidence,
    });
  }

  for (const r of relsRes.rows) {
    const p = bySlug.get(r.company_slug);
    if (!p) continue;
    p.relationships.push({
      relatedName: r.related_name,
      relationType: r.relation_type,
      fact: {
        value: r.value,
        sourceUrl: r.source_url,
        sourceDate: r.source_date,
        quote: r.quote,
        confidence: r.confidence,
      },
    });
  }

  for (const c of conflictsRes.rows) {
    const p = bySlug.get(c.company_slug);
    if (!p || !VALID_FIELDS.has(c.field)) continue;
    p.conflicts.push({ field: c.field as FactField, values: c.values ?? [] });
  }

  for (const s of sourcesRes.rows) {
    const p = bySlug.get(s.company_slug);
    if (!p) continue;
    p.sourcesUsed.push({ url: s.url, title: s.title, date: s.source_date });
  }

  return [...bySlug.values()];
}

export async function saveProfileToDb(profile: CompanyProfile): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await upsertProfileWithClient(client, profile);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteProfileFromDb(slug: string): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  const res = await pool.query("DELETE FROM companies WHERE slug = $1", [slug]);
  return (res.rowCount ?? 0) > 0;
}

export async function createBuildLog(companyName: string, companySlug?: string | null): Promise<number | null> {
  try {
    const ok = await ensureDbInitialized();
    if (!ok) return null;
    const pool = getPool()!;
    const res = await pool.query<{ id: string }>(
      `INSERT INTO build_logs (company_name, company_slug, status)
       VALUES ($1, $2, 'running')
       RETURNING id`,
      [companyName, companySlug ?? null],
    );
    return Number(res.rows[0]?.id ?? 0) || null;
  } catch {
    return null;
  }
}

export async function finishBuildLog(
  id: number | null,
  result:
    | {
        status: "completed";
        companySlug: string;
        factsAdded: number;
        rejectedCount: number;
        conflictsCount: number;
        sourcesCount: number;
        validationSummary: ValidationReasonStat[];
      }
    | { status: "failed"; errorMessage: string },
): Promise<void> {
  if (!id) return;
  try {
    const pool = getPool();
    if (!pool) return;
    if (result.status === "completed") {
      await pool.query(
        `UPDATE build_logs
         SET status = 'completed',
             company_slug = $2,
             facts_added = $3,
             rejected_count = $4,
             conflicts_count = $5,
             sources_count = $6,
             validation_summary = $7::jsonb,
             finished_at = NOW()
         WHERE id = $1`,
        [
          id,
          result.companySlug,
          result.factsAdded,
          result.rejectedCount,
          result.conflictsCount,
          result.sourcesCount,
          JSON.stringify(result.validationSummary),
        ],
      );
    } else {
      await pool.query(
        `UPDATE build_logs
         SET status = 'failed', error_message = $2, finished_at = NOW()
         WHERE id = $1`,
        [id, result.errorMessage],
      );
    }
  } catch {
    // Non-fatal logging error.
  }
}

export interface BuildLogEntry {
  id: number;
  companyName: string;
  companySlug: string | null;
  status: "running" | "completed" | "failed";
  factsAdded: number;
  rejectedCount: number;
  conflictsCount: number;
  sourcesCount: number;
  validationSummary: ValidationReasonStat[];
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export async function getRecentBuildLogs(limit = 12): Promise<BuildLogEntry[]> {
  try {
    const ok = await ensureDbInitialized();
    if (!ok) return [];
    const pool = getPool()!;
    const res = await pool.query<{
      id: string;
      company_name: string;
      company_slug: string | null;
      status: BuildLogEntry["status"];
      facts_added: number;
      rejected_count: number;
      conflicts_count: number;
      sources_count: number;
      validation_summary: ValidationReasonStat[] | null;
      error_message: string | null;
      started_at: Date;
      finished_at: Date | null;
    }>(
      `SELECT id, company_name, company_slug, status, facts_added, rejected_count, conflicts_count, sources_count, validation_summary, error_message, started_at, finished_at
       FROM build_logs
       ORDER BY started_at DESC
       LIMIT $1`,
      [limit],
    );
    return res.rows.map((r) => ({
      id: Number(r.id),
      companyName: r.company_name,
      companySlug: r.company_slug,
      status: r.status,
      factsAdded: r.facts_added ?? 0,
      rejectedCount: r.rejected_count ?? 0,
      conflictsCount: r.conflicts_count ?? 0,
      sourcesCount: r.sources_count ?? 0,
      validationSummary: Array.isArray(r.validation_summary) ? r.validation_summary : [],
      errorMessage: r.error_message,
      startedAt: r.started_at.toISOString(),
      finishedAt: r.finished_at ? r.finished_at.toISOString() : null,
    }));
  } catch {
    return [];
  }
}

export interface DatabaseHealth {
  provider: "postgresql";
  configured: boolean;
  connected: boolean;
  database: string | null;
  buildRuns: number;
  error?: string;
}

export async function getDatabaseHealth(): Promise<DatabaseHealth> {
  const url = getDatabaseUrl();
  const database = safeDatabaseLabel(url);
  if (!url) {
    return {
      provider: "postgresql",
      configured: false,
      connected: false,
      database: null,
      buildRuns: 0,
      error: "DATABASE_URL is not set",
    };
  }
  try {
    await ensureDbInitialized();
    const pool = getPool()!;
    const res = await pool.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM build_logs");
    return {
      provider: "postgresql",
      configured: true,
      connected: true,
      database,
      buildRuns: Number(res.rows[0]?.count ?? 0),
    };
  } catch (err) {
    return {
      provider: "postgresql",
      configured: true,
      connected: false,
      database,
      buildRuns: 0,
      error: err instanceof Error ? err.message : "Database connection failed",
    };
  }
}
