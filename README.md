<div align="center">

<img src="app/icon.svg" alt="Ethiopian Company Intelligence logo" width="64" height="64" />

# Ethiopian Company Intelligence

**Evidence behind every business.**

An evidence-first corporate intelligence platform for Ethiopia — built from public sources in English and Amharic, with every fact linked to its source URL, date, and verbatim quote.

**DevFest Addis 2026 Hackathon · Challenge 03** (Shega × Hulugram × GDG Addis)

[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-071421?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0B1C2E?style=flat-square&logo=typescript&logoColor=56D6C2)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0B1C2E?style=flat-square&logo=tailwindcss&logoColor=19C6AD)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/Vitest-42%20passed-19C6AD?style=flat-square&labelColor=071421)](#verify)
[![Audit](https://img.shields.io/badge/npm_audit-0_vulnerabilities-E7B64F?style=flat-square&labelColor=071421)](#verify)

<br />

<img src="docs/screenshots/eci-checkpoint.png" alt="Ethiopian Company Intelligence landing page with Ethiopia-wide corporate network map" width="100%" />

</div>

---

## Why Ethiopian Company Intelligence?

To research a traditional Ethiopian company today — a manufacturer, cement producer, beverage firm, or holding group — banks, investors, suppliers, and journalists piece together scattered news, directories, and word of mouth by hand.

**Ethiopian Company Intelligence (ECI)** turns public records into structured, traceable company profiles:

- **Evidence, not guesses:** every displayed fact requires a retrieved public URL, publication date (or `unknown`), and a verbatim supporting quote.
- **Honest gaps & conflicts:** missing facts explicitly say *"not found in public sources."* When sources disagree, both values are shown side by side.
- **Bilingual from the ground up:** full English / Amharic (`EN` / `አማ`) interface, Ethiopic homophone-aware search, and a real-time **Addis AI Amharic voice assistant**.
- **Built for real decisions:** side-by-side sector comparisons, an ownership & partner graph, a business tracker, and printable/exportable (CSV & JSON) one-page supplier checks.

---

## Product Preview

### Nationwide Map & Verified Locations
| Ethiopia Network (Default) | Company Locations (Evidence-Only) |
| :---: | :---: |
| <img src="docs/screenshots/eci-checkpoint.png" alt="Ethiopia Network view connecting 10 major Ethiopian cities" width="100%" /> | <img src="docs/screenshots/eci-locations-view.png" alt="Company Locations view showing honest empty state when no sourced locations exist yet" width="100%" /> |
| *59-point Natural Earth silhouette with 10 major Ethiopian cities & illustrative corridors.* | *Plots gold diamond markers strictly from sourced HQ/branch facts — zero fictional pins.* |

### Intelligence Home & Company Directory
| Intelligence Home (`/home`) | Company Directory (`/discover`) |
| :---: | :---: |
| <img src="docs/screenshots/eci-home.png" alt="Intelligence Home overview with EN/AM search and real stats" width="100%" /> | <img src="docs/screenshots/eci-discover.png" alt="Company Directory featuring official company logos" width="100%" /> |
| *Welcome overview with integrated EN/AM search, real metrics, sectors, and feed.* | *Responsive grid with 10 verified local official logos, filters, and supplier check links.* |

### Addis AI Amharic Voice Assistant & Mobile Experience
| Addis AI Voice Assistant (`am-hana`) | Mobile Responsive (`390×844`) |
| :---: | :---: |
| <img src="docs/screenshots/eci-addis-ai.png" alt="Addis AI Amharic voice assistant panel open with live microphone controls" width="100%" /> | <img src="docs/screenshots/eci-mobile.png" alt="Mobile landing view of Ethiopian Company Intelligence" width="100%" /> |
| *Live Addis Scribe STT, grounded EN/AM answers, and Addis Voices 2 streaming TTS.* | *Clean single-row mobile header, drawer navigation, and simplified map view.* |

---

## Three Connected Experiences

1. **Landing Page (`/`)** — introduces ECI's evidence-first mission with an interactive **Ethiopia-Wide Corporate Intelligence Network** (switchable between *Ethiopia Network* and *Company Locations*), core principles, 3-step workflow, and featured companies.
2. **Intelligence Home (`/home`)** — main discovery hub with integrated English/Amharic search, live directory stats, sector explorer cards, featured companies, and a dated business intelligence feed.
3. **Research Workspace**
   - `/discover` — searchable, sector-filtered directory of 12 starter companies across Beverages, Cement & construction materials, and Groups & manufacturing.
   - `/companies/[slug]` — full corporate research profile with expandable evidence quotes, source hostnames, confidence levels, conflict callouts, and consulted sources.
   - `/compare` — compare 2–4 companies side by side with official logos and sourced cells.
   - `/graph` — deterministic force-directed ownership & partner map with Ethiopic-normalized search, relationship filters, and accessible table view.
   - `/tracker` — chronological timeline of dated news, hiring, and expansion signals (`unknown` dates sort last).
   - `/report/[slug]` — printable one-page supplier / counterparty check with trust scorecard and RFC 4180 formula-safe CSV / JSON export.
   - `/build` — live SSE profile builder with real-time validator audit counts, cancel control, and PostgreSQL build history.

---

## Addis AI — Real-Time Amharic Voice Assistant

Integrated into the floating **Addis AI** launcher across the platform using documented server-side ticket issuance (`ADDIS_API_KEY` never leaves the server):

- **Live transcription:** `POST /api/v1/scribe/sessions` issues a 60-second single-use WebSocket ticket; browser captures 16 kHz mono PCM16 frames via [public/scribe-pcm-worklet.js](public/scribe-pcm-worklet.js) with partial & finalized transcription.
- **Grounded intelligence chat:** `POST /api/v1/chat_generate` answers in Amharic or English strictly from real platform context, returning clickable profile, compare, sector, graph, and live-build links.
- **Streaming speech:** `POST /api/v1/realtime/sessions` streams **Addis Voices 2** MP3 chunks over WebSocket → `MediaSource` (default voice **`am-hana`**, 69 live Amharic voices via `GET /api/v1/voice/voices?language=am`). English replies fall back cleanly to browser speech synthesis.
- **Always accessible:** text input fallback, distinct `IDLE` / `LISTENING` / `PROCESSING` / `SPEAKING` / `ERROR` states, playback interruption, and `prefers-reduced-motion` support.

---

## Architecture

```text
Browser ──► Next.js 15 App Router (/, /home, /discover, /companies, /compare, /graph, /tracker, /report, /build)
        ├──► GET  /api/build?name=…              (Server-Sent Events, live extraction pipeline)
        ├──► POST /api/assistant                 (Addis AI grounded EN/AM chat + navigation links)
        ├──► GET  /api/assistant/voices          (Cached Addis Voices 2 Amharic catalog)
        ├──► POST /api/assistant/scribe-session  (60s single-use Scribe STT WebSocket ticket)
        └──► POST /api/assistant/voice-session   (Short-lived Voices 2 streaming TTS ticket)
                │
                ▼
        lib/pipeline.ts
          1. lib/normalize.ts – EN/AM alias normalisation & Ethiopic homophone folding
          2. lib/search.ts    – Exa (primary) / Tavily (fallback), 6 public-web query templates
          3. lib/gemini.ts    – Gemini generateContent REST, structured JSON extraction
          4. lib/validate.ts  – deterministic trust layer: reject unsourced/unquoted facts,
                                strip phone numbers/personal emails, flag conflicts
          5. lib/store.ts     – PostgreSQL (optional) + JSON snapshot + in-memory cache
```

> **Key design choice:** the LLM never writes from memory. It only extracts candidate facts from retrieved public pages, and deterministic code decides what is saved and displayed.

---

## Setup

```bash
npm install
cp .env.example .env.local
```

Configure `.env.local` (never commit this file or paste keys into chat):

```env
# Optional — PostgreSQL persistence (falls back to JSON + in-memory without it)
DATABASE_URL=postgresql://postgres:password@localhost:5432/ethiopian_company_intelligence

# Required for live profile extraction
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash

# Required for reliable web search (primary provider)
EXA_API_KEY=
EXA_SEARCH_TYPE=auto

# Optional fallback (used if EXA_API_KEY is empty)
TAVILY_API_KEY=

# Optional — enables Addis AI Amharic voice & chat assistant
ADDIS_API_KEY=
```

- **Gemini key:** <https://aistudio.google.com/apikey>
- **Exa key:** <https://dashboard.exa.ai> (free monthly credits). *Why Exa?* On 2026-12-24 Tavily's site returned CloudFront 403 and keyless search was blocked from our network, so we switched primary search to Exa while keeping Tavily as a fallback (see [AI_USE_LOG.md](AI_USE_LOG.md)).
- **Addis AI key:** <https://docs.addisassistant.com>

### Optional PostgreSQL setup

```bash
npm run db:init
```

### Seed starter profiles & run locally

```bash
npm run seed:profiles                         # populates data/profiles.json via the live pipeline
npm run seed:profiles -- bgi-ethiopia         # seed a single company first to verify
npm run dev                                   # http://localhost:3000
```

Without extraction keys, the app still runs cleanly and displays honest empty / *"not found"* states — nothing is faked.

---

## Verify

```bash
npm run typecheck    # TypeScript strict check (0 errors)
npm test             # Vitest 5 suite (42/42 tests across 8 files)
npm run build        # Production Next.js build
npm audit            # 0 vulnerabilities (vitest 5.1.2, postcss override ^8.5.35)
curl localhost:3000/api/health
```

---

## Deployment

Works on any Node host (Vercel, Railway, Render, or a VPS):

```bash
npm run build && npm start
```

Set `GEMINI_API_KEY`, `GEMINI_MODEL`, `EXA_API_KEY`, and optionally `ADDIS_API_KEY` and `DATABASE_URL` in your host's environment variables. Commit `data/profiles.json` after seeding so the 12 starter profiles render immediately on deploy.

---

## 5-Minute Judge Demo Flow

1. **Landing (`/`):** show the Ethiopia-wide network map and toggle to **Company Locations** to demonstrate honest evidence-only mapping.
2. **Addis AI:** open the voice panel, select `am-hana`, and ask in Amharic: *"የMIDROC ኢትዮጵያ ባለቤት ማን ነው?"* or *"ዳሸን ቢራን ከሄይነከን ኢትዮጵያ ጋር አነጻጽርልኝ።"*
3. **Discover (`/discover`):** search `"ሚድሮክ"` in Amharic, open MIDROC Ethiopia, expand a supporting quote, and click through to the source hostname.
4. **Compare & Supplier Check:** compare the cement manufacturers side by side, then open `/report/[slug]` and show PDF print + CSV/JSON export.
5. **Live Build (`/build`):** let a judge name a company live, narrate the pipeline + validator audit counts, and verify the resulting sourced profile.

---

## Assets, Data & Rules Compliance

- **Official company logos:** 10 verified logos stored locally under `public/logos/` with source attribution in [public/logos/SOURCES.md](public/logos/SOURCES.md). Companies without a verified standalone logo use a styled monogram fallback.
- **Public sources only:** Facebook, LinkedIn, and Instagram are excluded in search and rejected again during validation.
- **Privacy protection:** private phone numbers and personal emails are stripped in code before storage or display.
- **Security:** `ADDIS_API_KEY`, `GEMINI_API_KEY`, and `EXA_API_KEY` stay strictly server-side; voice tickets are short-lived and served with `Cache-Control: no-store`; CSV exports neutralize spreadsheet formula injection.
- **AI transparency:** see [AI_USE_LOG.md](AI_USE_LOG.md) and [SUBMISSION_NOTES.md](SUBMISSION_NOTES.md).
