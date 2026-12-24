/**
 * Runs the SAME retrieval-grounded pipeline over the 12 seed companies and
 * writes sourced profiles to data/profiles.json (commit that file).
 *
 * Usage:
 *   cp .env.example .env.local   # add GEMINI_API_KEY (TAVILY_API_KEY optional — search runs keyless without it)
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
import { factCount, type CompanyProfile } from "../lib/types";

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    console.error(
      "Missing GEMINI_API_KEY. Copy .env.example to .env.local and add your Gemini key, then re-run. " +
        "Tavily search works keyless (rate-limited) without TAVILY_API_KEY.",
    );
    process.exit(1);
  }
  console.log(
    process.env.TAVILY_API_KEY
      ? "Tavily: using API key."
      : "Tavily: no API key set — using free keyless search (rate-limited). Add TAVILY_API_KEY for higher limits.",
  );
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
  console.log(`\nWrote ${Object.keys(existing).length} profile(s) to data/profiles.json`);
  console.log("Review a few facts against their sources, then commit data/profiles.json.");
}

main();
