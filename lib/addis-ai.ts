import { randomUUID } from "node:crypto";

/**
 * Server-side adapter for Addis AI (https://docs.addisassistant.com).
 *
 * Verified live endpoints:
 *   - POST /api/v1/chat_generate            (text response, target_language: "am" | "en")
 *   - GET  /api/v1/voice/voices?language=am (Addis Voices 2 catalog)
 *   - POST /api/v1/scribe/sessions          (60s single-use STT WebSocket ticket)
 *   - POST /api/v1/realtime/sessions        (short-lived Voices 2 TTS WebSocket ticket)
 *
 * Security invariants:
 *   - ADDIS_API_KEY stays strictly server-side (x-api-key header only).
 *   - Never logs keys or session tickets.
 *   - Browser only receives short-lived session tickets, never permanent credentials.
 *   - Never fakes responses when ADDIS_API_KEY is missing or upstream fails.
 */

const ADDIS_BASE = "https://api.addisassistant.com/api/v1";

export const DEFAULT_AMHARIC_VOICE = "am-hana";
const FEATURED_VOICE_ORDER = [
  "am-hana",
  "am-hamen",
  "am-simon",
  "am-makda",
  "am-kidist",
  "am-eyob",
  "am-getachew",
];

export interface AddisVoice {
  id: string;
  name: string;
  descriptor: string;
  language: string;
  gender: string;
  style?: string;
  isDefault?: boolean;
  isAvailable: boolean;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AddisAssistantRequest {
  prompt: string;
  lang?: "en" | "am";
  history?: ChatTurn[];
  contextSummary?: string;
}

export interface AddisAssistantResult {
  configured: boolean;
  reply?: string;
  error?: string;
  modelVersion?: string;
  provider: "addis-ai";
}

export interface ScribeSessionTicket {
  websocket_url: string;
  token: string;
  expires_at?: string;
  max_audio_seconds?: number;
  backend: "turbo" | "standard";
  request_id: string;
}

export interface RealtimeVoiceTicket {
  websocket_url: string;
  token: string;
  expires_at?: string;
  voice_id: string;
  language: string;
  audio_format: "mp3";
  max_text_characters: number;
}

/* --------------------- Simple per-IP rate limiter --------------------- */

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  // Periodic pruning to keep memory bounded.
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function clientIpFromRequest(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  return req.headers.get("x-real-ip")?.trim().slice(0, 64) || "local";
}

function getApiKey(): string | null {
  return process.env.ADDIS_API_KEY?.trim() || null;
}

export function isAddisAiConfigured(): boolean {
  return Boolean(getApiKey());
}

/* ------------------------- Voice Catalog (cached) --------------------- */

let voiceCache: { expiresAt: number; voices: AddisVoice[] } | null = null;

export async function listAmharicVoices(): Promise<AddisVoice[]> {
  const apiKey = getApiKey();
  if (!apiKey) return [];
  if (voiceCache && voiceCache.expiresAt > Date.now()) return voiceCache.voices;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${ADDIS_BASE}/voice/voices?language=am`, {
      signal: controller.signal,
      headers: { "x-api-key": apiKey },
    });
    if (!res.ok) return voiceCache?.voices ?? [];
    const json = (await res.json()) as {
      data?: {
        id: string;
        name: string;
        descriptor?: string;
        language?: string;
        gender?: string;
        style?: string;
        is_available?: boolean;
      }[];
    };
    const raw = (json.data ?? [])
      .filter((v) => v.id && v.is_available !== false)
      .map<AddisVoice>((v) => ({
        id: v.id,
        name: v.name || v.id,
        descriptor: v.descriptor || "",
        language: v.language || "am",
        gender: v.gender || "",
        style: v.style,
        isDefault: v.id === DEFAULT_AMHARIC_VOICE,
        isAvailable: true,
      }));

    // Put curated assistant voices first (am-hana default, then am-hamen, am-simon, etc.).
    raw.sort((a, b) => {
      const ia = FEATURED_VOICE_ORDER.indexOf(a.id);
      const ib = FEATURED_VOICE_ORDER.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name.localeCompare(b.name);
    });

    voiceCache = { expiresAt: Date.now() + 5 * 60 * 1000, voices: raw };
    return raw;
  } catch {
    return voiceCache?.voices ?? [];
  } finally {
    clearTimeout(timer);
  }
}

export function isValidAmharicVoiceId(id: string): boolean {
  return /^am-[a-z0-9-]{2,40}$/.test(id);
}

/* --------------------- Scribe Live STT Session ------------------------ */

export async function createScribeSession(opts: {
  lang?: "am" | "en";
  backend?: "turbo" | "standard";
}): Promise<{ ticket?: ScribeSessionTicket; error?: string; status?: number }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { error: "ADDIS_API_KEY is not configured.", status: 503 };
  }

  const lang = opts.lang === "en" ? "en" : "am";
  // Per docs: English requires backend "turbo". For Amharic, turbo is 3x faster at the same rate.
  const backend: "turbo" | "standard" = lang === "en" ? "turbo" : opts.backend === "standard" ? "standard" : "turbo";
  const requestId = randomUUID();

  const body: Record<string, string> = {
    backend,
    chunk: "320ms",
    request_id: requestId,
  };
  // Per docs: omit language for Amharic default; send language: "en" for English.
  if (lang === "en") body.language = "en";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${ADDIS_BASE}/scribe/sessions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      return {
        status: res.status === 429 ? 429 : 502,
        error:
          res.status === 401 || res.status === 403
            ? "Addis AI rejected the API key."
            : res.status === 429
              ? "Too many live transcription sessions active. Please wait a moment and try again."
              : `Could not start live transcription session (HTTP ${res.status}).`,
      };
    }

    const json = (await res.json()) as {
      data?: {
        token?: string;
        websocket_url?: string;
        expires_at?: string;
        max_audio_seconds?: number;
      };
    };
    if (!json.data?.token || !json.data?.websocket_url) {
      return { status: 502, error: "Invalid Scribe session response." };
    }

    return {
      ticket: {
        websocket_url: json.data.websocket_url,
        token: json.data.token,
        expires_at: json.data.expires_at,
        max_audio_seconds: json.data.max_audio_seconds,
        backend,
        request_id: requestId,
      },
    };
  } catch {
    return { status: 502, error: "Could not reach Addis Scribe service." };
  } finally {
    clearTimeout(timer);
  }
}

/* ---------------- Voices 2 Realtime Streaming Session ----------------- */

export async function createRealtimeVoiceSession(opts: {
  voiceId?: string;
  maxTextCharacters?: number;
}): Promise<{ ticket?: RealtimeVoiceTicket; error?: string; status?: number }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { error: "ADDIS_API_KEY is not configured.", status: 503 };
  }

  const candidate = opts.voiceId?.trim() || DEFAULT_AMHARIC_VOICE;
  const voiceId = isValidAmharicVoiceId(candidate) ? candidate : DEFAULT_AMHARIC_VOICE;
  const maxChars = Math.min(1000, Math.max(100, opts.maxTextCharacters ?? 1000));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${ADDIS_BASE}/realtime/sessions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        voice_id: voiceId,
        language: "am",
        audio_format: "mp3",
        max_text_characters: maxChars,
      }),
    });

    if (!res.ok) {
      return {
        status: res.status === 429 ? 429 : 502,
        error:
          res.status === 401 || res.status === 403
            ? "Addis AI rejected the API key."
            : res.status === 429
              ? "Voice streaming rate limit reached. Please wait a moment."
              : `Could not start voice streaming session (HTTP ${res.status}).`,
      };
    }

    const json = (await res.json()) as {
      data?: {
        token?: string;
        websocket_url?: string;
        expires_at?: string;
        voice_id?: string;
        language?: string;
        max_text_characters?: number;
      };
    };
    if (!json.data?.token || !json.data?.websocket_url) {
      return { status: 502, error: "Invalid voice session response." };
    }

    return {
      ticket: {
        websocket_url: json.data.websocket_url,
        token: json.data.token,
        expires_at: json.data.expires_at,
        voice_id: json.data.voice_id || voiceId,
        language: json.data.language || "am",
        audio_format: "mp3",
        max_text_characters: json.data.max_text_characters || maxChars,
      },
    };
  } catch {
    return { status: 502, error: "Could not reach Addis Voices service." };
  } finally {
    clearTimeout(timer);
  }
}

/* -------------------------- Chat Generation --------------------------- */

export async function askAddisAi(req: AddisAssistantRequest): Promise<AddisAssistantResult> {
  const apiKey = getApiKey();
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
    return { configured: true, provider: "addis-ai", error: "Please enter a question." };
  }

  const targetLanguage: "am" | "en" = req.lang === "am" ? "am" : "en";

  const systemGuide =
    targetLanguage === "am"
      ? [
          "አንተ የ«ኢትዮጵያ ኩባንያ መረጃ» (Ethiopian Company Intelligence) የድምጽ እና የጽሑፍ የንግድ ምርምር ረዳት ነህ።",
          "በተፈጥሯዊ፣ ግልጽ እና አጭር አማርኛ መልስ ስጥ (ለድምጽ ንባብ ተስማሚ እንዲሆን ከ2-4 አጭር ዓረፍተ ነገሮች ይበቃሉ)።",
          "ጥብቅ የታማኝነት ህግ፡ ከዚህ በታች በተሰጠው የመድረኩ እውነተኛ መረጃ (PLATFORM CONTEXT) ላይ ብቻ ተመስርተህ መልስ ስጥ።",
          "ባለቤትነትን፣ መሪዎችን፣ ቁጥሮችን ወይም ግንኙነቶችን በፍጹም አትገምት። መረጃው በማውጫው ውስጥ ካልተገኘ ወይም ኩባንያው ገና ካልተገነባ በግልጽ «ይህ መረጃ እስካሁን በሕዝብ ምንጮች ማውጫችን ውስጥ አልተገኘም» በልና ተጠቃሚው 'Build Profile' ገጽ እንዲጠቀም ምከር።",
          "የማርክዳውን ምልክቶችን (**, #, bullet lists) አትጠቀም — ንጹሕ የተፈጥሮ ንግግር ጻፍ።",
        ].join("\n")
      : [
          "You are the Addis AI business intelligence assistant inside Ethiopian Company Intelligence.",
          "Respond concisely in 2–4 natural, spoken-friendly sentences (no markdown symbols like ** or #).",
          "Strict evidence rule: answer ONLY from the real PLATFORM CONTEXT provided below. Never invent ownership, leaders, revenues, dates, or relationships.",
          "If a company has no sourced facts yet or the requested fact is missing, state honestly that it is not yet found in the platform's public-source records and suggest opening the company profile or running Build Profile.",
        ].join("\n");

  const recentHistory = (req.history ?? [])
    .slice(-4)
    .map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${h.content.slice(0, 350)}`)
    .join("\n");

  const composed = [
    systemGuide,
    req.contextSummary ? `\nPLATFORM CONTEXT (real records only):\n${req.contextSummary.slice(0, 3500)}` : "",
    recentHistory ? `\nRECENT CONVERSATION:\n${recentHistory}` : "",
    `\nUSER QUESTION:\n${cleanPrompt}`,
  ]
    .filter(Boolean)
    .join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28000);
  try {
    const res = await fetch(`${ADDIS_BASE}/chat_generate`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        prompt: composed,
        target_language: targetLanguage,
      }),
    });

    if (!res.ok) {
      return {
        configured: true,
        provider: "addis-ai",
        error:
          res.status === 401 || res.status === 403
            ? "Addis AI rejected the API key. Check ADDIS_API_KEY in .env.local."
            : res.status === 429
              ? "Addis AI rate limit reached. Please wait a moment and try again."
              : `Addis AI request failed (HTTP ${res.status}).`,
      };
    }

    const data = (await res.json()) as {
      response_text?: string;
      data?: { response_text?: string; text?: string; modelVersion?: string };
      modelVersion?: string;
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
    return {
      configured: true,
      provider: "addis-ai",
      reply: reply.trim(),
      modelVersion: data.data?.modelVersion ?? data.modelVersion,
    };
  } catch (err) {
    const msg =
      err instanceof Error && err.name === "AbortError"
        ? "Addis AI timed out. Please try again."
        : "Could not reach Addis AI service.";
    return { configured: true, provider: "addis-ai", error: msg };
  } finally {
    clearTimeout(timer);
  }
}
