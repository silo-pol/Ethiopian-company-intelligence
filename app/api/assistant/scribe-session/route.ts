import { NextResponse } from "next/server";
import {
  checkRateLimit,
  clientIpFromRequest,
  createScribeSession,
  isAddisAiConfigured,
} from "@/lib/addis-ai";

export const dynamic = "force-dynamic";

/**
 * Issues a short-lived (60s), single-use Addis Scribe live transcription ticket.
 * ADDIS_API_KEY never leaves the server.
 */
export async function POST(req: Request) {
  const ip = clientIpFromRequest(req);
  const limit = checkRateLimit(`scribe:${ip}`, 12, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many microphone sessions started. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec), "Cache-Control": "no-store" } },
    );
  }

  if (!isAddisAiConfigured()) {
    return NextResponse.json(
      { error: "Addis AI is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let lang: "am" | "en" = "am";
  try {
    const body = (await req.json()) as { lang?: string };
    if (body?.lang === "en") lang = "en";
  } catch {
    /* default am */
  }

  const result = await createScribeSession({ lang, backend: "turbo" });
  if (!result.ticket) {
    return NextResponse.json(
      { error: result.error ?? "Could not start Scribe session." },
      { status: result.status ?? 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(result.ticket, { headers: { "Cache-Control": "no-store" } });
}
