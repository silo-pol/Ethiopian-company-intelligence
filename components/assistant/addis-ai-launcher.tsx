"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/LanguageProvider";
import { CompanyIntelligenceMark } from "@/components/branding/company-intelligence-mark";
import type { SuggestedLink } from "@/lib/assistant-context";
import type { AddisVoice } from "@/lib/addis-ai";
import {
  speakBrowserFallback,
  startScribeMic,
  streamAddisVoice,
  type PlaybackController,
  type ScribeController,
} from "@/lib/voice-client";

type VoiceState = "idle" | "listening" | "processing" | "speaking" | "error";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  lang: "am" | "en";
  links?: SuggestedLink[];
}

const EXAMPLE_PROMPTS: Record<"am" | "en", string[]> = {
  am: [
    "የMIDROC ኢትዮጵያ ባለቤት ማን ነው?",
    "በኢትዮጵያ ያሉ የሲሚንቶ አምራቾችን አሳየኝ።",
    "ዳሸን ቢራን ከሄይነከን ኢትዮጵያ ጋር አነጻጽርልኝ።",
  ],
  en: [
    "Who owns MIDROC Ethiopia?",
    "Show me Ethiopian cement manufacturers.",
    "Compare Dashen Brewery and Heineken Ethiopia.",
  ],
};

const FALLBACK_VOICES: AddisVoice[] = [
  { id: "am-hana", name: "Hana", descriptor: "Attentive assistant delivery", language: "am", gender: "female", isDefault: true, isAvailable: true },
  { id: "am-hamen", name: "Hamen", descriptor: "Warm conversational delivery", language: "am", gender: "female", isAvailable: true },
  { id: "am-simon", name: "Simon", descriptor: "Calm storytelling voice", language: "am", gender: "male", isAvailable: true },
];

export function AddisAiLauncher({ configured }: { configured: boolean }) {
  const { lang: siteLang, tr } = useLang();
  const [open, setOpen] = useState(false);
  const [assistantLang, setAssistantLang] = useState<"am" | "en">("am");
  const [voices, setVoices] = useState<AddisVoice[]>(FALLBACK_VOICES);
  const [voiceId, setVoiceId] = useState("am-hana");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [state, setState] = useState<VoiceState>("idle");
  const [partialTranscript, setPartialTranscript] = useState("");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const micRef = useRef<ScribeController | null>(null);
  const playbackRef = useRef<PlaybackController | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  // Open from header button event.
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("eci:open-assistant", handler);
    return () => window.removeEventListener("eci:open-assistant", handler);
  }, []);

  // Load saved voice preference safely.
  useEffect(() => {
    try {
      const savedVoice = localStorage.getItem("eci-addis-voice");
      if (savedVoice && /^am-[a-z0-9-]+$/.test(savedVoice)) setVoiceId(savedVoice);
    } catch {
      /* ignore */
    }
  }, []);

  // Fetch live Amharic voice catalog once panel opens.
  useEffect(() => {
    if (!open || !configured) return;
    let active = true;
    fetch("/api/assistant/voices?language=am", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { voices?: AddisVoice[] } | null) => {
        if (!active || !data?.voices?.length) return;
        setVoices(data.voices);
        setVoiceId((curr) =>
          data.voices!.some((v) => v.id === curr) ? curr : "am-hana",
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, configured]);

  // Escape closes panel; unmount cleans up mic & audio.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    return () => {
      micRef.current?.abort();
      playbackRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, partialTranscript, state]);

  function stopPlayback() {
    playbackRef.current?.stop();
    playbackRef.current = null;
    setSpeakingMsgId(null);
    setState((curr) => (curr === "speaking" ? "idle" : curr));
  }

  function stopListening() {
    if (micRef.current) {
      setState("processing");
      micRef.current.stop();
      micRef.current = null;
    }
  }

  async function speakText(text: string, msgLang: "am" | "en", msgId: string) {
    stopPlayback();
    setSpeakingMsgId(msgId);
    setState("speaking");

    // Addis Voices 2 streaming supports Amharic & African languages.
    // For English replies, fall back cleanly to browser speech synthesis.
    if (msgLang !== "am") {
      playbackRef.current = speakBrowserFallback({
        text,
        lang: "en",
        onStart: () => {
          setSpeakingMsgId(msgId);
          setState("speaking");
        },
        onEnd: () => {
          playbackRef.current = null;
          setSpeakingMsgId(null);
          setState((curr) => (curr === "speaking" ? "idle" : curr));
        },
      });
      return;
    }

    try {
      playbackRef.current = await streamAddisVoice({
        text,
        voiceId,
        onStart: () => {
          setSpeakingMsgId(msgId);
          setState("speaking");
        },
        onEnd: () => {
          playbackRef.current = null;
          setSpeakingMsgId(null);
          setState((curr) => (curr === "speaking" ? "idle" : curr));
        },
        onError: (msg) => {
          playbackRef.current = null;
          setSpeakingMsgId(null);
          setError(msg);
          setState("error");
        },
      });
    } catch (err) {
      playbackRef.current = null;
      setSpeakingMsgId(null);
      setError(err instanceof Error ? err.message : "Could not play audio.");
      setState("error");
    }
  }

  async function sendQuestion(promptText: string, shouldSpeak: boolean) {
    const clean = promptText.trim();
    if (!clean || !configured) return;

    stopPlayback();
    setError(null);
    setPartialTranscript("");
    setLastPrompt(clean);

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      text: clean,
      lang: assistantLang,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setState("processing");

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: clean,
          lang: assistantLang,
          history: messages.slice(-4).map((m) => ({ role: m.role, content: m.text })),
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        lang?: "am" | "en";
        suggestedLinks?: SuggestedLink[];
        error?: string;
      };

      if (!res.ok || !data.reply) {
        setError(data.error ?? "Assistant request failed.");
        setState("error");
        return;
      }

      const replyLang = data.lang ?? assistantLang;
      const assistantMsg: Message = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply,
        lang: replyLang,
        links: data.suggestedLinks,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (shouldSpeak && autoSpeak) {
        await speakText(data.reply, replyLang, assistantMsg.id);
      } else {
        setState("idle");
      }
    } catch {
      setError(
        assistantLang === "am"
          ? "ከAddis AI ጋር መገናኘት አልተቻለም። እባክዎ ኢንተርኔትዎን ያረጋግጡ።"
          : "Network error while reaching Addis AI.",
      );
      setState("error");
    }
  }

  async function toggleMic() {
    if (!configured) return;
    if (state === "listening") {
      stopListening();
      return;
    }
    if (state === "speaking") {
      stopPlayback();
    }

    setError(null);
    setPartialTranscript("");
    setState("listening");

    try {
      const controller = await startScribeMic({
        lang: assistantLang,
        onPartial: (text) => setPartialTranscript(text),
        onFinal: (finalText) => {
          micRef.current = null;
          setPartialTranscript("");
          if (!finalText) {
            setState("idle");
            setError(
              assistantLang === "am"
                ? "ምንም ንግግር አልተሰማም። እባክዎ እንደገና ይሞክሩ።"
                : "No speech detected. Please try again.",
            );
            return;
          }
          void sendQuestion(finalText, true);
        },
        onError: (msg) => {
          micRef.current = null;
          setPartialTranscript("");
          setError(msg);
          setState("error");
        },
      });
      micRef.current = controller;
    } catch (err) {
      micRef.current = null;
      setPartialTranscript("");
      setError(err instanceof Error ? err.message : "Microphone could not be started.");
      setState("error");
    }
  }

  function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    void sendQuestion(text, autoSpeak && assistantLang === "am");
  }

  function changeVoice(next: string) {
    setVoiceId(next);
    try {
      localStorage.setItem("eci-addis-voice", next);
    } catch {
      /* ignore */
    }
  }

  const isAm = assistantLang === "am";
  const statusText =
    state === "listening"
      ? isAm ? "በማዳመጥ ላይ…" : "Listening…"
      : state === "processing"
        ? isAm ? "ጥያቄዎን በመረዳት ላይ…" : "Understanding your question…"
        : state === "speaking"
          ? isAm ? "አዲስ AI እየመለሰ ነው…" : "Addis AI is responding…"
          : state === "error"
            ? isAm ? "ችግር አጋጥሟል — እንደገና ይሞክሩ" : "Something went wrong"
            : isAm ? "መናገር ይጀምሩ" : "Start speaking";

  const activeVoice = voices.find((v) => v.id === voiceId) ?? FALLBACK_VOICES[0];

  return (
    <div className="no-print fixed bottom-4 right-4 z-50 sm:bottom-5 sm:right-5">
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={tr("assistantTitle")}
          className="mb-3 flex h-[min(640px,calc(100dvh-5.5rem))] w-[calc(100vw-2rem)] max-w-[410px] flex-col overflow-hidden rounded-[22px] border border-[#24394D] bg-[#071421] text-[#F4F7FA] shadow-2xl shadow-black/55"
        >
          {/* ---------- Header ---------- */}
          <header className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0B1C2E] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <CompanyIntelligenceMark size={30} />
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold leading-tight text-[#F4F7FA]">
                  {isAm ? "አዲስ AI የድምጽ ረዳት" : "Addis AI Voice Assistant"}
                </h2>
                <p className="flex items-center gap-1.5 text-[0.68rem] text-[#A8B8C8]">
                  <span
                    aria-hidden
                    className={`h-1.5 w-1.5 rounded-full ${configured ? "bg-[#19C6AD]" : "bg-[#E7B64F]"}`}
                  />
                  {configured
                    ? isAm ? "ቀጥታ ግንኙነት ዝግጁ ነው" : "Live voice & chat ready"
                    : isAm ? "ADDIS_API_KEY አልተጨመረም" : "Not configured"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Language switcher */}
              <div
                role="group"
                aria-label="Assistant language"
                className="inline-flex rounded-full border border-white/15 bg-[#071421] p-0.5 text-[0.7rem] font-bold"
              >
                <button
                  type="button"
                  onClick={() => setAssistantLang("am")}
                  aria-pressed={isAm}
                  className={
                    isAm
                      ? "cursor-pointer rounded-full bg-[#19C6AD] px-2.5 py-1 text-[#071421]"
                      : "cursor-pointer rounded-full px-2.5 py-1 text-[#A8B8C8] hover:text-white"
                  }
                >
                  አማ
                </button>
                <button
                  type="button"
                  onClick={() => setAssistantLang("en")}
                  aria-pressed={!isAm}
                  className={
                    !isAm
                      ? "cursor-pointer rounded-full bg-[#19C6AD] px-2.5 py-1 text-[#071421]"
                      : "cursor-pointer rounded-full px-2.5 py-1 text-[#A8B8C8] hover:text-white"
                  }
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopListening();
                  stopPlayback();
                  setOpen(false);
                }}
                aria-label="Close Addis AI assistant"
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[#A8B8C8] transition hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>
          </header>

          {/* ---------- Voice selector & Auto-speak bar ---------- */}
          {configured && (
            <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-[#0B1C2E]/60 px-4 py-2 text-xs">
              <label className="flex min-w-0 flex-1 items-center gap-2 text-[#A8B8C8]">
                <span className="shrink-0 font-semibold text-[#56D6C2]">
                  {isAm ? "ድምጽ:" : "Voice:"}
                </span>
                <select
                  value={voiceId}
                  onChange={(e) => changeVoice(e.target.value)}
                  aria-label={isAm ? "የአማርኛ ድምጽ ይምረጡ" : "Choose Amharic voice"}
                  className="min-w-0 flex-1 cursor-pointer truncate rounded-lg border border-white/15 bg-[#071421] px-2 py-1 text-xs text-[#F4F7FA] outline-none focus:border-[#19C6AD]"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.descriptor || v.id}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setAutoSpeak((v) => !v)}
                aria-pressed={autoSpeak}
                title={isAm ? "መልስ በድምጽ ይነበብ" : "Speak replies automatically"}
                className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold transition ${
                  autoSpeak
                    ? "border-[#19C6AD]/50 bg-[#19C6AD]/15 text-[#56D6C2]"
                    : "border-white/15 bg-transparent text-[#A8B8C8]"
                }`}
              >
                {autoSpeak ? (isAm ? "ድምጽ በርቷል" : "Auto-speak") : isAm ? "ድምጽ ጠፍቷል" : "Muted"}
              </button>
            </div>
          )}

          {/* ---------- Conversation area ---------- */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5 text-sm" aria-live="polite">
            {!configured && (
              <div className="rounded-xl border border-[#E7B64F]/35 bg-[#E7B64F]/10 p-3.5 text-xs leading-relaxed text-[#F4F7FA]">
                <p className="font-bold text-[#E7B64F]">{tr("assistantUnconfiguredTitle")}</p>
                <p className="mt-1 text-[#A8B8C8]">{tr("assistantUnconfiguredBody")}</p>
              </div>
            )}

            {messages.length === 0 && (
              <div className="space-y-2.5">
                <p className="text-xs leading-relaxed text-[#A8B8C8]">
                  {isAm
                    ? `በአማርኛ ይናገሩ ወይም ይጻፉ። የ${activeVoice.name} ድምጽ በAddis Voices 2 ቀጥታ ያነብብልዎታል።`
                    : "Speak in Amharic or English, or type a question about Ethiopian companies, ownership, sectors, or comparisons."}
                </p>
                <div className="flex flex-col gap-1.5">
                  {EXAMPLE_PROMPTS[assistantLang].map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={!configured || state === "processing"}
                      onClick={() => void sendQuestion(q, autoSpeak && isAm)}
                      className="cursor-pointer rounded-xl border border-white/10 bg-[#0B1C2E] px-3 py-2 text-left text-xs leading-snug text-[#F4F7FA] transition hover:border-[#19C6AD]/50 hover:bg-[#10253A] disabled:opacity-50"
                    >
                      “{q}”
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  lang={m.lang}
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-tr-sm bg-[#19C6AD] px-3.5 py-2.5 text-[0.83rem] font-medium leading-relaxed text-[#071421]"
                      : "max-w-[90%] rounded-2xl rounded-tl-sm border border-[#24394D] bg-[#10253A] px-3.5 py-2.5 text-[0.83rem] leading-relaxed text-[#F4F7FA]"
                  }
                >
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>

                  {m.role === "assistant" && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
                      {speakingMsgId === m.id ? (
                        <button
                          type="button"
                          onClick={stopPlayback}
                          className="cursor-pointer rounded-full bg-[#E7B64F] px-2.5 py-1 text-[0.68rem] font-bold text-[#1F1704]"
                        >
                          ■ {isAm ? "ድምጽ አቁም" : "Stop audio"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void speakText(m.text, m.lang, m.id)}
                          className="cursor-pointer rounded-full border border-[#19C6AD]/40 bg-[#19C6AD]/12 px-2.5 py-1 text-[0.68rem] font-semibold text-[#56D6C2] transition hover:bg-[#19C6AD]/25"
                        >
                          ▶ {m.lang === "am" ? "በአማርኛ አዳምጥ" : "Play audio"}
                        </button>
                      )}

                      {m.links?.map((lnk) => (
                        <Link
                          key={lnk.href}
                          href={lnk.href}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-white/15 bg-[#071421] px-2.5 py-1 text-[0.68rem] font-medium text-[#F4F7FA] transition hover:border-[#E7B64F] hover:text-[#E7B64F]"
                        >
                          {lnk.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Live transcription bubble */}
            {(state === "listening" || partialTranscript) && (
              <div className="flex justify-end">
                <div
                  lang={assistantLang}
                  className="max-w-[85%] rounded-2xl rounded-tr-sm border border-[#19C6AD]/50 bg-[#19C6AD]/12 px-3.5 py-2.5 text-[0.83rem] italic leading-relaxed text-[#56D6C2]"
                >
                  {partialTranscript || (isAm ? "በማዳመጥ ላይ… ይናገሩ" : "Listening… speak now")}
                </div>
              </div>
            )}

            {/* Error callout */}
            {error && (
              <div
                role="alert"
                className="flex items-start justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-500/12 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200"
              >
                <span>{error}</span>
                {lastPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendQuestion(lastPrompt, autoSpeak && isAm)}
                    className="shrink-0 cursor-pointer rounded-full bg-[#E7B64F] px-2.5 py-0.5 text-[0.68rem] font-bold text-[#1F1704]"
                  >
                    {isAm ? "እንደገና" : "Retry"}
                  </button>
                )}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* ---------- Central Microphone Interaction Dock ---------- */}
          <div className="border-t border-white/10 bg-[#0B1C2E] px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  disabled={!configured || state === "processing"}
                  onClick={() => {
                    if (state === "speaking") stopPlayback();
                    else void toggleMic();
                  }}
                  aria-label={statusText}
                  className={`relative grid h-14 w-14 shrink-0 cursor-pointer place-items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-45 ${
                    state === "listening"
                      ? "step-active bg-[#19C6AD] text-[#071421] shadow-lg shadow-[#19C6AD]/40"
                      : state === "speaking"
                        ? "bg-[#E7B64F] text-[#1F1704] shadow-lg shadow-[#E7B64F]/35"
                        : state === "processing"
                          ? "bg-[#10253A] text-[#56D6C2] ring-2 ring-[#19C6AD]/45"
                          : state === "error"
                            ? "bg-amber-500/20 text-amber-300 ring-2 ring-amber-400/50"
                            : "bg-[#19C6AD]/15 text-[#19C6AD] ring-2 ring-[#19C6AD]/50 hover:bg-[#19C6AD] hover:text-[#071421]"
                  }`}
                >
                  {state === "listening" ? (
                    <span className="h-4 w-4 rounded-sm bg-[#071421]" aria-hidden />
                  ) : state === "speaking" ? (
                    <span className="flex h-5 items-center gap-0.5" aria-hidden>
                      <span className="voice-bar h-3 w-1 rounded-full bg-[#1F1704]" />
                      <span className="voice-bar h-5 w-1 rounded-full bg-[#1F1704]" style={{ animationDelay: "160ms" }} />
                      <span className="voice-bar h-4 w-1 rounded-full bg-[#1F1704]" style={{ animationDelay: "320ms" }} />
                      <span className="voice-bar h-3 w-1 rounded-full bg-[#1F1704]" style={{ animationDelay: "480ms" }} />
                    </span>
                  ) : state === "processing" ? (
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#56D6C2]/30 border-t-[#56D6C2]" aria-hidden />
                  ) : (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="2" />
                      <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  )}
                </button>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#F4F7FA]">{statusText}</p>
                  <p className="truncate text-[0.7rem] text-[#A8B8C8]">
                    {state === "listening"
                      ? isAm ? "ለማቆም እንደገና ይጫኑ" : "Tap square to finish speaking"
                      : state === "speaking"
                        ? isAm ? "ለማቆም ይጫኑ" : "Tap to stop playback"
                        : isAm
                          ? `Addis Scribe · ${activeVoice.name}`
                          : "Addis Scribe · Voices 2"}
                  </p>
                </div>
              </div>

              {state === "listening" && (
                <button
                  type="button"
                  onClick={stopListening}
                  className="shrink-0 cursor-pointer rounded-full bg-[#E7B64F] px-3 py-1.5 text-xs font-bold text-[#1F1704]"
                >
                  {isAm ? "አቁም" : "Stop"}
                </button>
              )}
              {state === "speaking" && (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="shrink-0 cursor-pointer rounded-full bg-[#E7B64F] px-3 py-1.5 text-xs font-bold text-[#1F1704]"
                >
                  {isAm ? "አቁም" : "Stop"}
                </button>
              )}
            </div>

            {/* Text input fallback (always usable) */}
            <form onSubmit={handleTextSubmit} className="mt-3 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={!configured || state === "processing"}
                placeholder={
                  isAm ? "ወይም በአማርኛ / እንግሊዝኛ ይጻፉ…" : "Or type in English or Amharic…"
                }
                aria-label={tr("assistantPlaceholder")}
                className="flex-1 rounded-xl border border-white/15 bg-[#071421] px-3 py-2 text-xs text-[#F4F7FA] placeholder-[#A8B8C8]/70 outline-none focus:border-[#19C6AD] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!configured || state === "processing" || !input.trim()}
                className="cursor-pointer rounded-xl bg-[#19C6AD] px-3.5 py-2 text-xs font-bold text-[#071421] transition hover:bg-[#56D6C2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {tr("assistantSend")}
              </button>
            </form>
            {siteLang === "en" && !isAm && (
              <p className="mt-1.5 text-[0.65rem] text-[#A8B8C8]/80">
                English voice playback uses browser speech; switch to አማ for Addis Voices 2 streaming.
              </p>
            )}
          </div>
        </section>
      )}

      {/* ---------- Launcher pill ---------- */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={isAm ? "አዲስ AI የድምጽ ረዳት ክፈት" : "Open Addis AI Voice Assistant"}
          title={isAm ? "አዲስ AI — በአማርኛ ይናገሩ" : "Addis AI — Speak in Amharic or English"}
          className="inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border border-[#19C6AD]/55 bg-[#071421] pl-3.5 pr-4 text-sm font-semibold text-[#F4F7FA] shadow-xl shadow-black/35 transition hover:-translate-y-0.5 hover:border-[#19C6AD]"
        >
          <span
            aria-hidden
            className="grid h-7 w-7 place-items-center rounded-full bg-[#19C6AD]/20 text-[#19C6AD]"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="2.2" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </span>
          <span>{tr("assistantLabel")}</span>
          <span
            aria-hidden
            className={`h-2 w-2 rounded-full ${configured ? "pulse-dot bg-[#19C6AD]" : "bg-[#E7B64F]"}`}
          />
        </button>
      </div>
    </div>
  );
}
