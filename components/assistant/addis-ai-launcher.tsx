"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/LanguageProvider";
import { CompanyIntelligenceMark } from "@/components/branding/company-intelligence-mark";

interface Message {
  role: "user" | "assistant";
  text: string;
}

const QUICK_NAV = [
  { href: "/discover", en: "Search companies", am: "ኩባንያዎችን ይፈልጉ" },
  { href: "/compare", en: "Compare a sector", am: "ዘርፍ ያወዳድሩ" },
  { href: "/graph", en: "Ownership network", am: "የባለቤትነት ካርታ" },
  { href: "/build", en: "Build a profile live", am: "በቀጥታ መረጃ ይፍጠሩ" },
];

export function AddisAiLauncher({ configured }: { configured: boolean }) {
  const { lang, tr } = useLang();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("eci:open-assistant", handler);
    return () => window.removeEventListener("eci:open-assistant", handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || sending || !configured) return;
    setError(null);
    setInput("");
    setMessages((m) => [...m, { role: "user", text: prompt }]);
    setSending(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, lang }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setError(data.error ?? "Assistant request failed.");
      } else {
        setMessages((m) => [...m, { role: "assistant", text: data.reply! }]);
      }
    } catch {
      setError("Network error while reaching Addis AI.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="no-print fixed bottom-5 right-5 z-50">
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={tr("assistantTitle")}
          className="mb-3 flex w-[calc(100vw-2.5rem)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-lift)]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#071421] px-4 py-3.5 text-[#F4F7FA]">
            <div className="flex items-center gap-2.5">
              <CompanyIntelligenceMark size={30} />
              <div>
                <h2 className="text-sm font-bold leading-tight">{tr("assistantTitle")}</h2>
                <p className="text-[0.7rem] text-[#A8B8C8]">{tr("assistantSubtitle")}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[#A8B8C8] transition hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </header>

          <div className="max-h-[340px] space-y-3 overflow-y-auto p-4 text-sm">
            {/* Status pill */}
            <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
              <span
                className={`h-2 w-2 rounded-full ${configured ? "bg-[#19C6AD]" : "bg-[#E7B64F]"}`}
                aria-hidden
              />
              <span>
                {configured
                  ? lang === "am"
                    ? "Addis AI ተገናኝቷል"
                    : "Connected to Addis AI API"
                  : lang === "am"
                    ? "የAPI ቁልፍ አልተጨመረም"
                    : "Adapter ready — ADDIS_API_KEY not set"}
              </span>
            </div>

            {!configured && (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-xs leading-relaxed text-[var(--muted)]">
                <p className="font-semibold text-[var(--foreground)]">
                  {tr("assistantUnconfiguredTitle")}
                </p>
                <p className="mt-1">{tr("assistantUnconfiguredBody")}</p>
                <a
                  href="https://docs.addisassistant.com"
                  target="_blank"
                  rel="noreferrer"
                  className="link-source mt-2 inline-block"
                >
                  docs.addisassistant.com ↗
                </a>
              </div>
            )}

            {/* Helpful quick links (always work without Addis AI) */}
            <div>
              <p className="section-label">
                {lang === "am" ? "ፈጣን አሰሳ" : "Quick navigation"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_NAV.map((q) => (
                  <Link
                    key={q.href}
                    href={q.href}
                    onClick={() => setOpen(false)}
                    className="chip chip-neutral transition hover:border-[var(--primary)] hover:text-[var(--foreground)]"
                  >
                    {lang === "am" ? q.am : q.en} →
                  </Link>
                ))}
              </div>
            </div>

            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "ml-8 rounded-2xl rounded-tr-sm bg-[#0B1C2E] px-3.5 py-2.5 text-xs leading-relaxed text-[#F4F7FA]"
                    : "mr-6 rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--foreground)]"
                }
              >
                {m.text}
              </div>
            ))}

            {sending && (
              <p className="text-xs text-[var(--muted)]">
                {lang === "am" ? "በማሰብ ላይ..." : "Thinking with Addis AI..."}
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                {error}
              </p>
            )}
          </div>

          <form onSubmit={submit} className="flex gap-2 border-t border-[var(--border)] p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!configured || sending}
              placeholder={tr("assistantPlaceholder")}
              aria-label={tr("assistantPlaceholder")}
              className="input !rounded-xl !px-3 !py-2 !text-sm disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!configured || sending || !input.trim()}
              className="btn btn-primary !rounded-xl !px-4 !py-2 text-xs"
            >
              {tr("assistantSend")}
            </button>
          </form>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={tr("assistantTitle")}
          className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-[#19C6AD]/45 bg-[#071421] px-4 text-sm font-semibold text-[#F4F7FA] shadow-xl shadow-black/30 transition hover:-translate-y-0.5 hover:border-[#19C6AD]"
        >
          <span
            aria-hidden
            className={`h-2 w-2 rounded-full ${configured ? "bg-[#19C6AD]" : "bg-[#E7B64F]"}`}
          />
          <span>{tr("assistantLabel")}</span>
        </button>
      </div>
    </div>
  );
}
