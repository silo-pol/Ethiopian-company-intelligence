import { NextResponse } from "next/server";
import {
  DEFAULT_AMHARIC_VOICE,
  checkRateLimit,
  clientIpFromRequest,
  isAddisAiConfigured,
  listAmharicVoices,
} from "@/lib/addis-ai";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ip = clientIpFromRequest(req);
  const limit = checkRateLimit(`voices:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec), "Cache-Control": "no-store" } },
    );
  }

  if (!isAddisAiConfigured()) {
    return NextResponse.json(
      { configured: false, defaultVoice: DEFAULT_AMHARIC_VOICE, voices: [] },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const voices = await listAmharicVoices();
  return NextResponse.json(
    {
      configured: true,
      language: "am",
      defaultVoice: DEFAULT_AMHARIC_VOICE,
      voices,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
