export interface RetrievedSource {
  url: string;
  title: string;
  date: string; // YYYY-MM-DD or "unknown"
  content: string;
}

const BLOCKED = ["facebook.com", "linkedin.com", "instagram.com"];

async function tavilySearch(query: string, apiKey: string, signal: AbortSignal): Promise<RetrievedSource[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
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
    throw new Error(`Tavily search failed (${res.status}). ${body.slice(0, 200)}`);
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
  apiKey: string,
  onStep: (msg: string) => void,
): Promise<RetrievedSource[]> {
  const queries = buildQueries(name, amharicName, aliases);
  const byUrl = new Map<string, RetrievedSource>();
  let failures = 0;

  for (const [i, q] of queries.entries()) {
    onStep(`Searching public sources (${i + 1}/${queries.length})…`);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const results = await tavilySearch(q, apiKey, controller.signal);
      clearTimeout(timer);
      for (const r of results) if (!byUrl.has(r.url)) byUrl.set(r.url, r);
    } catch (e) {
      failures++;
      onStep(`One search failed (${e instanceof Error ? e.message : "unknown error"}). Continuing with what we have…`);
    }
  }
  if (byUrl.size === 0) {
    throw new Error(
      failures > 0
        ? "All searches failed. Check the Tavily API key and network, then try again."
        : "No public sources found for this company name. Try a different spelling or the Amharic name.",
    );
  }
  // Cap total context for the LLM; prefer longer, richer pages.
  return [...byUrl.values()].sort((a, b) => b.content.length - a.content.length).slice(0, 14);
}
