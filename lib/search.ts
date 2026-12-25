/**
 * Web search providers for the retrieval-grounded pipeline.
 *
 * Provider selection (first match wins):
 *   1. EXA_API_KEY set    -> Exa Search (primary; https://exa.ai/docs)
 *   2. TAVILY_API_KEY set -> Tavily Search with key
 *   3. neither            -> Tavily keyless (free, rate-limited, last resort)
 *
 * We switched the primary to Exa on 2026-12-24 after Tavily's website
 * returned CloudFront 403 and its keyless search was blocked (403/429)
 * from the team's connection. Tavily remains as a fallback.
 *
 * Every provider maps into RetrievedSource so Gemini extraction and code
 * validation are provider-agnostic and unchanged.
 */

export interface RetrievedSource {
  url: string;
  title: string;
  date: string; // YYYY-MM-DD or "unknown"
  content: string;
}

export const BLOCKED_DOMAINS = ["facebook.com", "linkedin.com", "instagram.com", "brand.com"];
export const BLOCKED_URL_PATTERNS = ["exa.ai/library"];

export type SearchProvider = "exa" | "tavily-key" | "tavily-keyless";

export interface SearchKeys {
  exaApiKey?: string | null;
  tavilyApiKey?: string | null;
}

export function selectSearchProvider(keys: SearchKeys): SearchProvider {
  if (keys.exaApiKey?.trim()) return "exa";
  if (keys.tavilyApiKey?.trim()) return "tavily-key";
  return "tavily-keyless";
}

export function searchProviderLabel(provider: SearchProvider): string {
  switch (provider) {
    case "exa":
      return "Exa search";
    case "tavily-key":
      return "Tavily search (API key)";
    case "tavily-keyless":
      return "Tavily keyless search (rate-limited fallback)";
  }
}

function isBlocked(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    BLOCKED_DOMAINS.some((b) => lower.includes(b)) ||
    BLOCKED_URL_PATTERNS.some((p) => lower.includes(p))
  );
}

function isoDate(value?: string | null): string {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "unknown";
}

/* ------------------------------- Exa ------------------------------- */

const EXA_SEARCH_TYPES = ["auto", "lite", "fast", "deep-lite", "deep"] as const;
export type ExaSearchType = (typeof EXA_SEARCH_TYPES)[number];

export function exaSearchType(value?: string | null): ExaSearchType {
  const v = value?.trim().toLowerCase();
  return (EXA_SEARCH_TYPES as readonly string[]).includes(v ?? "")
    ? (v as ExaSearchType)
    : "auto";
}

export function exaHeaders(apiKey: string): Record<string, string> {
  return { "Content-Type": "application/json", "x-api-key": apiKey.trim() };
}

export function exaRequestBody(query: string, type: ExaSearchType = "auto") {
  return {
    query,
    type,
    numResults: 5,
    excludeDomains: BLOCKED_DOMAINS,
    userLocation: "ET",
    contents: {
      text: { maxCharacters: 6000 },
      highlights: true,
    },
  };
}

export interface ExaResult {
  url?: string;
  title?: string | null;
  publishedDate?: string | null;
  text?: string | null;
  highlights?: string[] | null;
}

export function mapExaResults(results: ExaResult[] | undefined | null): RetrievedSource[] {
  return (results ?? [])
    .filter((r): r is ExaResult & { url: string } => Boolean(r.url) && !isBlocked(r.url!))
    .map((r) => {
      const highlights = (r.highlights ?? []).filter(Boolean).join("\n");
      const text = (r.text ?? "").trim();
      // Highlights are the query-relevant excerpts; full text gives the
      // extractor more to quote from. Prefer text, fall back to highlights,
      // and prepend highlights when both exist so relevant passages survive
      // the downstream content cap.
      const content = (text ? (highlights ? `${highlights}\n\n${text}` : text) : highlights).slice(0, 6000);
      return {
        url: r.url,
        title: r.title?.trim() || r.url,
        date: isoDate(r.publishedDate),
        content,
      };
    })
    .filter((r) => r.content.length > 80);
}

export function exaErrorMessage(status: number, body: string): string {
  const detail = body.slice(0, 200);
  if (status === 401 || status === 403) {
    return `Exa search failed (${status}): the API key was rejected. Check EXA_API_KEY in .env.local (create one at dashboard.exa.ai) and restart. ${detail}`;
  }
  if (status === 402) {
    return `Exa search failed (402): out of credits. Check your Exa balance at dashboard.exa.ai, or add TAVILY_API_KEY as a fallback. ${detail}`;
  }
  if (status === 429) {
    return `Exa search was rate-limited (429). Wait a minute and try again, or check your Exa plan limits at dashboard.exa.ai. ${detail}`;
  }
  return `Exa search failed (${status}). ${detail}`;
}

async function exaSearch(
  query: string,
  apiKey: string,
  type: ExaSearchType,
  signal: AbortSignal,
): Promise<RetrievedSource[]> {
  const res = await fetch("https://api.exa.ai/search", {
    method: "POST",
    signal,
    headers: exaHeaders(apiKey),
    body: JSON.stringify(exaRequestBody(query, type)),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(exaErrorMessage(res.status, body));
  }
  const data = (await res.json()) as { results?: ExaResult[] };
  return mapExaResults(data.results);
}

/* ------------------------------ Tavily ------------------------------ */

export type TavilyMode = "api-key" | "keyless";

/** With a key we authenticate normally; without one we use Tavily's free,
 * rate-limited keyless Search access (docs.tavily.com/documentation/keyless). */
export function tavilyMode(apiKey?: string | null): TavilyMode {
  return apiKey?.trim() ? "api-key" : "keyless";
}

export function tavilyHeaders(apiKey?: string | null): Record<string, string> {
  return tavilyMode(apiKey) === "api-key"
    ? { "Content-Type": "application/json", Authorization: `Bearer ${apiKey!.trim()}` }
    : { "Content-Type": "application/json", "X-Tavily-Access-Mode": "keyless" };
}

async function tavilySearch(
  query: string,
  apiKey: string | undefined,
  signal: AbortSignal,
): Promise<RetrievedSource[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    signal,
    headers: tavilyHeaders(apiKey),
    body: JSON.stringify({
      query,
      search_depth: "basic",
      max_results: 5,
      include_raw_content: true,
      exclude_domains: BLOCKED_DOMAINS,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const detail = body.slice(0, 200);
    if (tavilyMode(apiKey) === "keyless" && (res.status === 403 || res.status === 429 || /rate|limit|quota|credit/i.test(body))) {
      const retryAfter = body.match(/"retry_after_seconds"\s*:\s*(\d+)/)?.[1];
      throw new Error(
        `Tavily keyless search was rate-limited or blocked (${res.status}). ` +
          `Add EXA_API_KEY (dashboard.exa.ai) or TAVILY_API_KEY to .env.local for reliable search, or wait${retryAfter ? ` about ${retryAfter} seconds` : ""} and try again.`,
      );
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Tavily search failed (${res.status}): check TAVILY_API_KEY in .env.local. ${detail}`);
    }
    throw new Error(`Tavily search failed (${res.status}). ${detail}`);
  }
  const data = (await res.json()) as {
    results?: { url: string; title?: string; content?: string; raw_content?: string; published_date?: string }[];
  };
  return (data.results ?? [])
    .filter((r) => r.url && !isBlocked(r.url))
    .map((r) => ({
      url: r.url,
      title: r.title ?? r.url,
      date: isoDate(r.published_date),
      content: (r.raw_content || r.content || "").slice(0, 6000),
    }))
    .filter((r) => r.content.length > 80);
}

/* ---------------------------- Retrieval ----------------------------- */

export function buildQueries(name: string, amharicName: string, aliases: string[]): string[] {
  const main = `"${name}" Ethiopia`;
  const queries = [
    `${main} company overview products`,
    `${main} owner parent group shareholders`,
    `${main} CEO general manager leadership headquarters`,
    `${main} branches employees factory capacity locations`,
    `${main} news expansion investment hiring jobs 2025 2026`,
  ];
  if (amharicName) queries.push(`"${amharicName}" ኩባንያ ዜና`);
  else if (aliases[0]) queries.push(`"${aliases[0]}" Ethiopia company`);
  return queries;
}

export interface RetrieveOptions extends SearchKeys {
  exaSearchType?: string | null;
}

export async function retrieveSources(
  name: string,
  amharicName: string,
  aliases: string[],
  options: RetrieveOptions,
  onStep: (msg: string) => void,
): Promise<RetrievedSource[]> {
  const provider = selectSearchProvider(options);
  const queries = buildQueries(name, amharicName, aliases);
  const byUrl = new Map<string, RetrievedSource>();
  let failures = 0;
  let lastError = "";

  for (const [i, q] of queries.entries()) {
    // Pace keyless requests gently — the free tier is IP rate-limited.
    if (i > 0 && provider === "tavily-keyless") await new Promise((r) => setTimeout(r, 900));
    onStep(`Searching public sources (${i + 1}/${queries.length}) via ${searchProviderLabel(provider)}…`);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30000);
      let results: RetrievedSource[];
      try {
        results =
          provider === "exa"
            ? await exaSearch(q, options.exaApiKey!, exaSearchType(options.exaSearchType), controller.signal)
            : await tavilySearch(q, options.tavilyApiKey ?? undefined, controller.signal);
      } finally {
        clearTimeout(timer);
      }
      for (const r of results) if (!byUrl.has(r.url)) byUrl.set(r.url, r);
    } catch (e) {
      failures++;
      lastError = e instanceof Error ? e.message : "unknown error";
      onStep(`One search failed (${lastError}). Continuing with what we have…`);
    }
  }
  if (byUrl.size === 0) {
    if (failures === 0) {
      throw new Error("No public sources found for this company name. Try a different spelling or the Amharic name.");
    }
    const guidance =
      provider === "exa"
        ? "Check EXA_API_KEY and your Exa credits (dashboard.exa.ai), then try again."
        : provider === "tavily-key"
          ? "Check TAVILY_API_KEY and network, or add EXA_API_KEY (dashboard.exa.ai), then try again."
          : "Tavily keyless search is unreliable/blocked — add EXA_API_KEY (free key at dashboard.exa.ai) to .env.local and restart.";
    throw new Error(`All searches failed via ${searchProviderLabel(provider)}. ${lastError} ${guidance}`);
  }
  // Cap total context for the LLM; prefer longer, richer pages.
  return [...byUrl.values()].sort((a, b) => b.content.length - a.content.length).slice(0, 14);
}
