export interface RetrievedSource {
  url: string;
  title: string;
  date: string; // YYYY-MM-DD or "unknown"
  content: string;
}

const BLOCKED = ["facebook.com", "linkedin.com", "instagram.com"];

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

async function tavilySearch(query: string, apiKey: string | undefined, signal: AbortSignal): Promise<RetrievedSource[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    signal,
    headers: tavilyHeaders(apiKey),
    body: JSON.stringify({
      query,
      search_depth: "basic",
      max_results: 5,
      include_raw_content: true,
      exclude_domains: BLOCKED,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const detail = body.slice(0, 200);
    if (tavilyMode(apiKey) === "keyless" && (res.status === 403 || res.status === 429 || /rate|limit|quota|credit/i.test(body))) {
      const retryAfter = body.match(/"retry_after_seconds"\s*:\s*(\d+)/)?.[1];
      throw new Error(
        `Tavily keyless search was rate-limited or blocked (${res.status}). ` +
          `Add a TAVILY_API_KEY to .env.local for higher limits, or wait${retryAfter ? ` about ${retryAfter} seconds` : ""} and try again.`,
      );
    }
    throw new Error(`Tavily search failed (${res.status}). ${detail}`);
  }
  const data = (await res.json()) as {
    results?: { url: string; title?: string; content?: string; raw_content?: string; published_date?: string }[];
  };
  return (data.results ?? [])
    .filter((r) => r.url && !BLOCKED.some((b) => r.url.includes(b)))
    .map((r) => ({
      url: r.url,
      title: r.title ?? r.url,
      date: r.published_date && /^\d{4}-\d{2}-\d{2}/.test(r.published_date) ? r.published_date.slice(0, 10) : "unknown",
      content: (r.raw_content || r.content || "").slice(0, 6000),
    }))
    .filter((r) => r.content.length > 80);
}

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

export async function retrieveSources(
  name: string,
  amharicName: string,
  aliases: string[],
  apiKey: string | undefined,
  onStep: (msg: string) => void,
): Promise<RetrievedSource[]> {
  const queries = buildQueries(name, amharicName, aliases);
  const byUrl = new Map<string, RetrievedSource>();
  let failures = 0;
  let lastError = "";

  for (const [i, q] of queries.entries()) {
    // Pace keyless requests gently — the free tier is IP rate-limited.
    if (i > 0 && tavilyMode(apiKey) === "keyless") await new Promise((r) => setTimeout(r, 900));
    onStep(`Searching public sources (${i + 1}/${queries.length})…`);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const results = await tavilySearch(q, apiKey, controller.signal);
      clearTimeout(timer);
      for (const r of results) if (!byUrl.has(r.url)) byUrl.set(r.url, r);
    } catch (e) {
      failures++;
      lastError = e instanceof Error ? e.message : "unknown error";
      onStep(`One search failed (${lastError}). Continuing with what we have…`);
    }
  }
  if (byUrl.size === 0) {
    throw new Error(
      failures > 0
        ? tavilyMode(apiKey) === "keyless"
          ? `All searches failed in Tavily keyless mode. ${lastError} Add a TAVILY_API_KEY for higher limits, or wait and try again.`
          : `All searches failed. Check the Tavily API key and network, then try again. ${lastError}`
        : "No public sources found for this company name. Try a different spelling or the Amharic name.",
    );
  }
  // Cap total context for the LLM; prefer longer, richer pages.
  return [...byUrl.values()].sort((a, b) => b.content.length - a.content.length).slice(0, 14);
}
