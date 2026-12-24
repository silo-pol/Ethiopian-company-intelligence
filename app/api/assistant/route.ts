import { NextResponse } from "next/server";
import {
  askAddisAi,
  checkRateLimit,
  clientIpFromRequest,
  isAddisAiConfigured,
  type ChatTurn,
} from "@/lib/addis-ai";
import { buildAssistantContext, detectLanguage } from "@/lib/assistant-context";
import { getAllProfiles } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      configured: isAddisAiConfigured(),
      provider: "addis-ai",
      defaultVoice: "am-hana",
      capabilities: {
        chat: true,
        scribeLiveStt: true,
        voices2StreamingTts: true, // Amharic / African languages
      },
      docs: "https://docs.addisassistant.com",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  const ip = clientIpFromRequest(req);
  const limit = checkRateLimit(`assistant:${ip}`, 25, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many assistant requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec), "Cache-Control": "no-store" } },
    );
  }

  try {
    const body = (await req.json()) as {
      prompt?: string;
      lang?: "en" | "am";
      history?: { role?: string; content?: string }[];
    };
    const prompt = String(body.prompt ?? "").trim().slice(0, 1200);
    if (!prompt) {
      return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
    }
    if (!isAddisAiConfigured()) {
      return NextResponse.json(
        {
          configured: false,
          provider: "addis-ai",
          error:
            "Addis AI is not configured yet. Add ADDIS_API_KEY to .env.local to enable live English & Amharic assistance.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    // Auto-match Ethiopic script when user speaks/types Amharic regardless of UI toggle.
    const effectiveLang = detectLanguage(prompt, body.lang === "en" ? "en" : "am");

    const history: ChatTurn[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (h): h is { role: "user" | "assistant"; content: string } =>
              (h?.role === "user" || h?.role === "assistant") && typeof h.content === "string",
          )
          .slice(-6)
          .map((h) => ({ role: h.role, content: h.content.slice(0, 500) }))
      : [];

    const profiles = await getAllProfiles();
    const ctx = buildAssistantContext(prompt, profiles, effectiveLang);

    const result = await askAddisAi({
      prompt,
      lang: effectiveLang,
      history,
      contextSummary: ctx.contextSummary,
    });

    if (result.error) {
      return NextResponse.json(
        { ...result, suggestedLinks: ctx.suggestedLinks, matchedCompanies: ctx.matchedCompanies },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      {
        ...result,
        lang: effectiveLang,
        suggestedLinks: ctx.suggestedLinks,
        matchedCompanies: ctx.matchedCompanies,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}
