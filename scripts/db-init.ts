/**
 * Initializes the PostgreSQL schema and seeds the 12 starter company identities
 * (plus any already-built profiles found in data/profiles.json).
 *
 * Usage:
 *   npm run db:init
 */
import fs from "node:fs";
import path from "node:path";

for (const file of [".env.local", ".env"]) {
  try {
    for (const line of fs.readFileSync(path.join(process.cwd(), file), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* file may not exist */
  }
}

import { forceDbInit, getPool, loadProfilesFromDb } from "../lib/db";
import { factCount } from "../lib/types";

async function main() {
  try {
    await forceDbInit();
    const profiles = await loadProfilesFromDb();
    const totalFacts = profiles.reduce((n, p) => n + factCount(p), 0);
    const built = profiles.filter((p) => p.status === "built").length;
    console.log(
      `PostgreSQL ready: ${profiles.length} companies (${built} built, ${totalFacts} sourced facts).`,
    );
  } finally {
    await getPool()?.end();
  }
}

main().catch((err) => {
  console.error("Failed to initialize PostgreSQL:", err instanceof Error ? err.message : err);
  process.exit(1);
});
