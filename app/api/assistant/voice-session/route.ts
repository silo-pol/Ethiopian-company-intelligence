import { NextResponse } from "next/server";
import {
  DEFAULT_AMHARIC_VOICE,
  checkRateLimit,
  clientIpFromRequest,
  createRealtimeVoiceSession,
  isAddisAiConfigured,
} from "@/lib/addis-ai";

export const dynamic = "force-dynamic";

/**
 * Issues a short-lived Addis Voices 2 streaming TTS WebSocket session ticket.
 * ADDIS_API_KEY never leaves the server.
 * Note: Addis Voices 2 streaming currently supports African languages (default "am").
 */
export async function POST(req: Request) {
  const ip = clientIpFromRequest(req);
  const limit = checkRateLimit(`tts:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many voice playback requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec), "Cache-Control": "no-store" } },
    );
  }

  if (!isAddisAiConfigured()) {
    return NextResponse.json(
      { error: "Addis AI is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let voiceId = DEFAULT_AMHARIC_VOICE;
  try {
    const body = (await req.json()) as { voiceId?: string };
    if (typeof body?.voiceId === "string" && body.voiceId.trim()) {
      voiceId = body.voiceId.trim();
    }
  } catch {
    /* keep default */
  }

  const result = await createRealtimeVoiceSession({ voiceId, maxTextCharacters: 1000 });
  if (!result.ticket) {
    return NextResponse.json(
      { error: result.error ?? "Could not start voice session." },
      { status: result.status ?? 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(result.ticket, { headers: { "Cache-Control": "no-store" } });
}
