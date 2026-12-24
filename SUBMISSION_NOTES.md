# Submission description — draft skeleton

One page for the submission form. Replace bracketed parts; keep it honest.

## Challenge

Challenge 03 — Ethiopian Company Intelligence (Shega).

## Starting point and what works now

Started Thursday morning with [team size, starting point]. Now live:
searchable portal (English/Amharic) of [12] traditional companies across
beverages, cement and groups/manufacturing; sourced profiles; sector
comparison; ownership map; news/hiring/expansion tracker; one-page supplier
check; and live profile building for a company named on the spot.
Live link: [URL] · Repository: [URL]

## How we used AI tools

See `AI_USE_LOG.md`. Headline: retrieval-grounded extraction with Gemini;
code validator rejects unsourced facts. Mistake caught: [one real example].

## Architecture

Diagram and request flow are in `README.md`. One design choice: the LLM never
writes from memory — it extracts only from retrieved public pages, and
deterministic code validates every fact before display. We rejected
[alternative, e.g. letting the model answer from knowledge / a graph database]
because [reason].

## Buyer, route to market, costs

Buyer: bank credit and procurement teams, importers and investors vetting
Ethiopian suppliers/counterparties; journalists and job seekers as secondary
users. Route to market: [direct sales to banks/importers, partnerships,
freemium portal]. Pricing: [per-seat subscription / per-report fee, ETB].
Costs: hosting [ETB/month], per profile ≈ 6 Exa searches + 1 Gemini call
≈ [calculate from your usage], data is public sources.

## One constraint and how we solved it

[Example: no clean public top-100 taxpayers list and thin Amharic web
coverage. We anchored on reported large taxpayers in traditional sectors,
searched in both languages with alias normalisation, and made gaps explicit
instead of filling them with guesses.]

## Data sources

Public web only via Exa search (Tavily fallback): company sites, Ethiopian business news
(Addis Fortune, Capital, The Reporter, Ethiopian Business Review, Shega),
official pages, job adverts. Login-walled social pages excluded; no private
groups; no personal phone numbers shown.

## Earlier code reused

[Declare honestly: e.g. "App scaffold generated with Muse from our spec
during the event; no pre-event project code reused" — or list anything else.]
