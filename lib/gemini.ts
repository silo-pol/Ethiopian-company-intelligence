import type { RetrievedSource } from "./search";
import type { RawExtraction } from "./validate";
import { FACT_FIELDS } from "./types";

/**
 * Gemini Developer API (Google AI Studio key), REST + fetch, no SDK.
 * POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent
 * Auth: x-goog-api-key header. Structured output via
 * generationConfig.responseMimeType + responseSchema (OpenAPI subset).
 */

const FACT_SCHEMA = {
  type: "OBJECT",
  properties: {
    value: { type: "STRING" },
    sourceUrl: { type: "STRING" },
    sourceDate: { type: "STRING" },
    quote: { type: "STRING" },
    confidence: { type: "STRING", enum: ["high", "medium", "low"] },
  },
  required: ["value", "sourceUrl", "sourceDate", "quote", "confidence"],
};

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    amharicName: { type: "STRING" },
    aliases: { type: "ARRAY", items: { type: "STRING" } },
    sector: { type: "STRING" },
    facts: {
      type: "OBJECT",
      properties: Object.fromEntries(
        FACT_FIELDS.map((f) => [f.key, { type: "ARRAY", items: FACT_SCHEMA }]),
      ),
    },
    relationships: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          relatedName: { type: "STRING" },
          relationType: {
            type: "STRING",
            enum: ["parent-group", "subsidiary", "owner", "partner", "shared-owner", "other"],
          },
          fact: FACT_SCHEMA,
        },
        required: ["relatedName", "relationType", "fact"],
      },
    },
  },
  required: ["facts", "relationships"],
};

export async function extractWithGemini(
  companyName: string,
  sources: RetrievedSource[],
  apiKey: string,
  model: string,
): Promise<RawExtraction> {
  const sourceBlock = sources
    .map(
      (s, i) =>
        `--- SOURCE ${i + 1} ---\nURL: ${s.url}\nTITLE: ${s.title}\nDATE: ${s.date}\nCONTENT:\n${s.content.slice(0, 4500)}`,
    )
    .join("\n\n");

  const prompt = `You extract a company profile for "${companyName}" (Ethiopia) ONLY from the sources below.

STRICT RULES:
- Use ONLY information stated in the sources. Never use your own knowledge.
- Every fact MUST have: value, sourceUrl (copied EXACTLY from a source URL below), sourceDate (the source DATE, or "unknown"), quote (a short exact snippet from that source supporting the fact), confidence.
- If a field is not supported by the sources, return an empty array for it. "Not found" is correct; guessing is forbidden.
- If sources disagree (e.g. different founding years), include BOTH facts. Do not choose.
- Do not include phone numbers, personal emails, or private individuals' personal details. Company leaders' names and roles are fine.
- Watch out for similarly named companies: only include facts clearly about "${companyName}".
- relationships: parent group, subsidiaries, owners, partners mentioned in sources, each with its own fact+quote.
- news/hiring/expansion: dated items only, newest first, max 5 each.
- Keep values short and factual.

SOURCES:
${sourceBlock}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
            temperature: 0.1,
          },
        }),
      },
    );
  } catch (e) {
    throw new Error(`Gemini request failed: ${e instanceof Error ? e.message : "network error"}`);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Gemini API error (${res.status}). Check GEMINI_API_KEY and GEMINI_MODEL="${model}". ${body.slice(0, 300)}`,
    );
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("Gemini returned an empty response. Try again.");
  try {
    return JSON.parse(text) as RawExtraction;
  } catch {
    throw new Error("Gemini returned invalid JSON. Try again.");
  }
}
