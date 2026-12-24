# AI use log — Challenge 03

Judges weight effective AI use at 25%. Keep this honest and specific: what we
asked, how we checked, what the AI got wrong, how we caught and fixed it.
Fill in the bracketed parts with real examples from the build.

## Tools used

- Muse (Meta AI) — initial app scaffold and pipeline code, from our spec:
  retrieval-grounded extraction, every fact sourced, honest gaps.
- Gemini (`gemini-2.5-flash`) — runtime extraction of facts from retrieved
  public sources, structured JSON output.
- Exa — public web search (English + Amharic query templates), primary
  provider. Tavily kept as fallback (see mistake/failure #5).
- [Copilot / other tools the team used — add here]

## How we guided the AI

- We specified the trust rules up front: the LLM may only extract from
  retrieved pages; every fact needs value + source URL + date + quote;
  "not found" beats guessing; conflicts are shown, not resolved.
- We required code-level validation (`lib/validate.ts`) so the model proposes
  and deterministic code disposes.
- [Add: prompts you gave Copilot/other tools during the two days]

## Mistakes caught and corrected

1. **Hallucinated sources (by design, caught by validator).** Extraction
   models can cite URLs that were never retrieved. Our validator rejects any
   fact whose `sourceUrl` is not in the retrieved set, and any fact without a
   supporting quote. Unit tests in `tests/validate.test.ts` prove it.
   - Real example from our seed run: [company, fact, what was wrong, how we
     spotted it — fill in after `npm run seed:profiles`]
2. **Similar company names.** [Example: a fact about a different company with
   a similar name that we caught while reviewing seeded profiles — fill in]
3. **Personal details in sources.** Public pages contain phone numbers;
   extraction could copy them. We strip phone/email patterns in code and
   test it.
4. [Add one mistake from your own coding with AI tools: what it produced,
   how you checked (test/run/read), and the fix]
5. **Search provider failure, caught live (2026-12-24).** We first built on
   Tavily, including its keyless mode so no extra key was needed. Tavily's
   website then returned CloudFront 403, and keyless search returned 403
   blocked from the team's connection — seeding wrote 0 profiles. Because
   the pipeline never fakes data, the failure was loud and honest instead of
   silent. Fix: switched primary search to Exa (same retrieved-source shape,
   so extraction/validation were untouched), Tavily kept as fallback.

## How we checked the work

- Unit tests for the validator and Amharic/English name normalisation
  (`npm test`).
- Manual spot-checks: clicked through [N] facts across [N] profiles to their
  sources; corrected [examples].
- Live-build tests on companies we had not prepared: [list them, note any
  failures and how the app degraded].
- `npm run build` + smoke tests of pages and `/api/health` before submission.
