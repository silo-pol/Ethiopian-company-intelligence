/**
 * Server-side adapter for Addis AI (https://docs.addisassistant.com).
 * Uses the verified REST endpoint:
 *   POST https://api.addisassistant.com/api/v1/chat_generate
 *   Header: x-api-key: $ADDIS_API_KEY
 *   Body:   { prompt: string }
 *
 * Never exposes API keys to the browser and never fakes responses when
 * ADDIS_API_KEY is absent.
 */

export interface AddisAssistantRequest {
  prompt: string;
  lang?: "en" | "am";
  contextSummary?: string;
}

export interface AddisAssistantResult {
  configured: boolean;
  reply?: string;
  error?: string;
  provider: "addis-ai";
}

const ADDIS_CHAT_URL = "https://api.addisassistant.com/api/v1/chat_generate";

export function isAddisAiConfigured(): boolean {
  return Boolean(process.env.ADDIS_API_KEY?.trim());
}

export async function askAddisAi(req: AddisAssistantRequest): Promise<AddisAssistantResult> {
  const apiKey = process.env.ADDIS_API_KEY?.trim();
  if (!apiKey) {
    return {
      configured: false,
      provider: "addis-ai",
      error:
        "Addis AI is not configured yet. Add ADDIS_API_KEY to .env.local to enable live English & Amharic assistance.",
    };
  }

  const cleanPrompt = req.prompt.trim().slice(0, 1200);
  if (!cleanPrompt) {
    return {
      configured: true,
      provider: "addis-ai",
      error: "Please enter a question.",
    };
  }

  const systemGuide =
    req.lang === "am"
      ? "አንተ የኢትዮጵያ ኩባንያ መረጃ (Ethiopian Company Intelligence) ረዳት ነህ። በአማርኛ ግልጽ እና አጭር መልስ ስጥ። ስለ ኩባንያዎች የማታውቀውን እውነታ በፍጹም አትገምት፤ ከተሰጠው ማውጫ ውጭ የሆነ ነገር ካለ ተጠቃሚው 'Build profile' ገጽ እንዲጠቀም ምከር።"
      : "You are the Addis AI assistant inside Ethiopian Company Intelligence. Give concise, helpful answers in plain language. Never invent facts about Ethiopian companies; if information is not in the provided directory summary, suggest using the platform's live 'Build Company Profile' pipeline to pull sourced public data.";

  const composed = [
    systemGuide,
    req.contextSummary ? `\nPLATFORM CONTEXT (real directory snapshot):\n${req.contextSummary.slice(0, 3000)}` : "",
    `\nUSER QUESTION:\n${cleanPrompt}`,
  ]
    .filter(Boolean)
    .join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(ADDIS_CHAT_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({ prompt: composed }),
    });

    if (!res.ok) {
      return {
        configured: true,
        provider: "addis-ai",
        error:
          res.status === 401 || res.status === 403
            ? "Addis AI rejected the API key. Check ADDIS_API_KEY in .env.local."
            : res.status === 429
              ? "Addis AI rate limit reached. Please try again in a moment."
              : `Addis AI request failed (HTTP ${res.status}).`,
      };
    }

    const data = (await res.json()) as {
      response_text?: string;
      data?: { response_text?: string; text?: string };
      choices?: { message?: { content?: string } }[];
      text?: string;
    };
    const reply =
      data.data?.response_text ??
      data.response_text ??
      data.data?.text ??
      data.choices?.[0]?.message?.content ??
      data.text ??
      "";

    if (!reply.trim()) {
      return {
        configured: true,
        provider: "addis-ai",
        error: "Addis AI returned an empty response.",
      };
    }
    return { configured: true, provider: "addis-ai", reply: reply.trim() };
  } catch (err) {
    const msg = err instanceof Error && err.name === "AbortError"
      ? "Addis AI timed out. Please try again."
      : "Could not reach Addis AI service.";
    return { configured: true, provider: "addis-ai", error: msg };
  } finally {
    clearTimeout(timer);
  }
}
