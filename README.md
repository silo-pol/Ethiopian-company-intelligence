# Ethiopian Company Intelligence

**Evidence-first company research for Ethiopia.** Search established companies,
build new profiles from public sources, and inspect every claim back to its
source.

DevFest Addis 2026 Hackathon · Challenge 03 (Shega × Hulugram × GDG Addis)

Profiles are built from public sources in English and Amharic. Every fact links
to its source and supporting quote; gaps are marked **"not found in public
sources"** instead of being guessed.

## What it does

1. **Searchable portal** — search 12 starter companies (beverages, cement &
   construction materials, groups & manufacturing) in English or Amharic,
   filter by sector.
2. **Company profiles** — what it does, founded, headquarters, ownership,
   parent group, leaders, locations, size signals, products, news, hiring,
   expansion. Every fact: value + quote + source link + date + confidence.
   Conflicting sources are shown side by side.
3. **Build a new profile live** — type any company name; watch the pipeline
   search public sources (English + Amharic), extract with Gemini, validate
   every fact in code, and return a profile in about a minute.
4. **Sector comparison** — 2–4 companies side by side.
5. **Ownership & partner map** — graph derived only from sourced
   relationship facts (honest empty state until profiles are built).
6. **News / hiring / expansion tracker** — dated, sourced timeline.
7. **One-page supplier check** — printable counterparty report with facts,
   gaps, conflicts, confidence and sources.
8. **English / Amharic interface** — switch languages from the navigation;
   language preference is saved in the browser.
9. **Dark mode** — switch between light and dark themes; your choice is saved.
10. **PostgreSQL support** — store company profiles and build history in
    PostgreSQL, with JSON-file and in-memory storage available when a database
    is not configured.

## What makes it different

- **Evidence, not guesses:** facts must have a supporting quote and a retrieved
  public source before they can appear in a profile.
- **Visible uncertainty:** conflicting sources stay visible, and missing facts
  are clearly identified.
- **Built for local discovery:** search company names and aliases in English or
  Amharic, with a bilingual interface.
- **Useful for real decisions:** compare companies, explore sourced
  relationships, track business signals, or print/export a supplier check.
- **Flexible storage:** use PostgreSQL for persistent shared data, or run with
  the included JSON-backed profile store.

## Setup

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local` and add your keys (never commit this file, never paste
keys into chat):

```env
# Optional — PostgreSQL persistence
DATABASE_URL=postgresql://postgres:password@localhost:5432/ethiopian_company_intelligence

# Required — extraction LLM
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
# Required for reliable web search (primary provider)
EXA_API_KEY=
EXA_SEARCH_TYPE=auto
# Optional fallback only (used if EXA_API_KEY is empty)
TAVILY_API_KEY=
```

- Gemini key (required): https://aistudio.google.com/apikey
- Exa key (required for search): https://dashboard.exa.ai — free monthly
  credits. Search provider selection: `EXA_API_KEY` → Exa; else
  `TAVILY_API_KEY` → Tavily; else Tavily keyless (rate-limited last resort).
- Why Exa? We started on Tavily, but on 2026-12-24 Tavily's website returned
  CloudFront 403 and its keyless search was blocked (403/429) from the team's
  connection, so seeding produced 0 profiles. We switched the primary search
  provider to Exa the same day; Tavily remains a fallback. Extraction and
  validation did not change. (See `AI_USE_LOG.md`.)

### Database (optional)

Set `DATABASE_URL` to a PostgreSQL connection string to persist company
profiles and live-build history in PostgreSQL. Initialize the schema and seed
starter company identities with:

```bash
npm run db:init
```

Without `DATABASE_URL`, the app uses its JSON profile store and in-memory
fallback for live-built profiles. Do not commit credentials or a real
connection string.

Then populate the 12 starter profiles through the same pipeline judges will
see live, and start the app:

```bash
npm run seed:profiles        # writes data/profiles.json — review, then commit it
npm run dev                  # http://localhost:3000
```

Seed only some companies: `npm run seed:profiles -- bgi-ethiopia derba-cement`

Test one company before seeding all twelve:
`npm run seed:profiles -- bgi-ethiopia`, check the sourced-fact count, then
run the full seed.

Without keys the app still runs: profiles show honest "not found" states and
a setup banner naming the missing key. Nothing is faked.

## Verify

```bash
npm test          # unit tests
npm run typecheck
npm run build
curl localhost:3000/api/health   # config incl. searchProvider exa/tavily-key/tavily-keyless (never the keys), profile/fact counts
```

## Architecture

```
Browser ──► Next.js pages (search / profile / compare / graph / tracker / report)
        └─► GET /api/build?name=…  (Server-Sent Events, live progress)
                │
                ▼
        lib/pipeline.ts
          1. normalise name + aliases (EN/AM, Ethiopic homophone folding)
          2. lib/search.ts   – Exa (primary) / Tavily (fallback) search,
                               6 query templates (overview, ownership,
                               leadership, size/locations, news/hiring/
                               expansion, Amharic), public pages only,
                               login-walled social domains excluded
          3. lib/gemini.ts   – Gemini generateContent REST, structured JSON
                               (responseMimeType + responseSchema),
                               extract ONLY from retrieved sources
          4. lib/validate.ts – reject facts without a quote, facts citing a
                               URL that was not retrieved, non-public
                               sources; strip phone numbers/personal
                               emails; surface conflicts
          5. lib/store.ts    – cache to data/generated-profiles.json
                               (+ in-memory on read-only hosts)
```

How a request flows: judge types a company → SSE progress steps stream to the
browser → Exa returns public pages → Gemini extracts candidate facts with
quotes → validator drops anything unsourced → profile is saved and rendered
with gaps marked "not found".

Key design choice: **the LLM never writes from memory.** It only extracts from
retrieved pages, and code — not the model — decides what is shown. That is
what makes "click any fact, see the source" true.

## Deployment

Any Node host works (Vercel, Railway, Render, a VPS):

```bash
npm run build && npm start
```

Set `GEMINI_API_KEY`, `GEMINI_MODEL` and `EXA_API_KEY` in the host's
environment settings (`TAVILY_API_KEY` optional fallback). Commit `data/profiles.json` after seeding so the 12
starter profiles are live immediately. Live-built profiles cache in memory on
serverless hosts and to `data/generated-profiles.json` on hosts with a
writable disk.

## Demo script for judges (5 minutes)

1. **Search** "ሚድሮክ" (Amharic) → open MIDROC Ethiopia. Click any fact's
   source. Point at a "not found" field: "we would rather show a gap than
   guess."
2. **Compare** the four cement companies side by side.
3. **Supplier check** for one company → print preview. "This is what a bank
   or procurement team reads before signing."
4. **Live test:** "Name a company that is not in our database." Build it live,
   narrate the progress steps, then click a fact to its source.
5. **Ownership map / tracker** if relationship and news facts were found.
6. Close with the buyer: banks, importers and procurement teams vetting
   suppliers; per-seat subscription or per-report pricing; cost per profile
   is a handful of search + one LLM call.

Failure recovery to mention: a failed search still returns a partial profile
with honest gaps; unsourced or hallucinated facts are rejected by the
validator (see `AI_USE_LOG.md`); a missing Gemini key produces a clear setup
message, never fake data; search-provider errors name the provider and the
fix (Exa 401 = check key, 402 = credits, 429 = rate limit).

## Data & rules compliance

- Public sources only; Facebook/LinkedIn/Instagram excluded in search and
  rejected again in validation.
- No private individuals' phone numbers or personal emails — stripped in code.
- Every fact carries source URL, date (or "unknown") and a supporting quote.
- Conflicts shown, not silently resolved.
