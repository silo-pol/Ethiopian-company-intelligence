import { NextResponse } from "next/server";
import { askAddisAi, isAddisAiConfigured } from "@/lib/addis-ai";
import { getAllProfiles } from "@/lib/store";
import { factCount } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    configured: isAddisAiConfigured(),
    provider: "addis-ai",
    docs: "https://docs.addisassistant.com",
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { prompt?: string; lang?: "en" | "am" };
    const prompt = String(body.prompt ?? "").trim();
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
        { status: 503 },
      );
    }

    const profiles = await getAllProfiles();
    const contextSummary = profiles
      .slice(0, 20)
      .map(
        (c) =>
          `- ${c.name}${c.amharicName ? ` (${c.amharicName})` : ""} | sector: ${c.sector} | status: ${c.status} | sourcedFacts: ${factCount(c)}`,
      )
      .join("\n");

    const result = await askAddisAi({
      prompt,
      lang: body.lang === "am" ? "am" : "en",
      contextSummary,
    });

    if (result.error) {
      return NextResponse.json(result, { status: 502 });
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}
