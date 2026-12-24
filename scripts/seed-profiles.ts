/**
 * Runs the SAME retrieval-grounded pipeline over the 12 seed companies and
 * writes sourced profiles to data/profiles.json (commit that file).
 *
 * Usage:
 *   cp .env.example .env.local   # add GEMINI_API_KEY + EXA_API_KEY (TAVILY_API_KEY optional fallback)
 *   npm run seed:profiles
 *   npm run seed:profiles -- bgi-ethiopia derba-cement   # only these slugs
 */
import fs from "node:fs";
import path from "node:path";

// Load .env.local manually (no dotenv dependency).
for (const file of [".env.local", ".env"]) {
  try {
    for (const line of fs.readFileSync(path.join(process.cwd(), file), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* file may not exist */ }
}

import { SEED_COMPANIES } from "../lib/seed";
import { buildProfile } from "../lib/pipeline";
import { getPool } from "../lib/db";
import { factCount, type CompanyProfile } from "../lib/types";

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    console.error(
      "Missing GEMINI_API_KEY. Copy .env.example to .env.local and add your Gemini key, then re-run. " +
        "You also need EXA_API_KEY (free key at dashboard.exa.ai) for web search.",
    );
    process.exit(1);
  }
  if (process.env.EXA_API_KEY?.trim()) {
    console.log(`Search provider: Exa (type=${process.env.EXA_SEARCH_TYPE?.trim() || "auto"}).`);
  } else if (process.env.TAVILY_API_KEY?.trim()) {
    console.log("Search provider: Tavily (API key). Tip: EXA_API_KEY is the primary provider.");
  } else {
    console.warn(
      "WARNING: no EXA_API_KEY or TAVILY_API_KEY set — falling back to Tavily keyless search, " +
        "which is rate-limited and often blocked (403). Add EXA_API_KEY (free key at dashboard.exa.ai) to .env.local.",
    );
  }
  const only = process.argv.slice(2);
  const targets = SEED_COMPANIES.filter((c) => only.length === 0 || only.includes(c.slug));
  const outFile = path.join(process.cwd(), "data", "profiles.json");
  let existing: Record<string, CompanyProfile> = {};
  try { existing = JSON.parse(fs.readFileSync(outFile, "utf8")); } catch { /* fresh */ }

  for (const company of targets) {
    console.log(`\n=== ${company.name} (${company.slug}) ===`);
    try {
      const profile = await buildProfile(
        { name: company.name, amharicName: company.amharicName, aliases: company.aliases, sector: company.sector, slug: company.slug },
        (step, detail) => console.log(`  ${step}${detail ? ` — ${detail}` : ""}`),
      );
      existing[company.slug] = profile;
      console.log(`  -> ${factCount(profile)} sourced facts, ${profile.conflicts.length} conflict(s)`);
    } catch (e) {
      console.error(`  FAILED: ${e instanceof Error ? e.message : e}`);
      console.error("  Continuing with the next company; re-run this slug later.");
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(existing, null, 2));
  }
  console.log(`\nWrote ${Object.keys(existing).length} profile(s) to data/profiles.json (and PostgreSQL if DATABASE_URL is configured).`);
  console.log("Review a few facts against their sources, then commit data/profiles.json.");
  await getPool()?.end();
}

main();
