"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { t, type Lang, type StringKey } from "@/lib/i18n";

const STORAGE_KEY = "eci-lang";

interface LangContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggle: () => void;
  tr: (key: StringKey) => string;
}

const LangContext = createContext<LangContextValue>({
  lang: "en",
  setLang: () => {},
  toggle: () => {},
  tr: (key) => t(key, "en"),
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "am" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      /* ignore */
    }
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }

  function toggle() {
    setLang(lang === "en" ? "am" : "en");
  }

  return (
    <LangContext.Provider value={{ lang, setLang, toggle, tr: (k) => t(k, lang) }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

export function T({ k }: { k: StringKey }) {
  const { tr } = useLang();
  return <>{tr(k)}</>;
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language"
      className="ml-1 inline-flex h-9 shrink-0 items-center rounded-full border border-white/20 bg-white/10 p-0.5 text-xs font-bold"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={
          lang === "en"
            ? "cursor-pointer rounded-full bg-white px-2.5 py-1 text-[#0a1a2f] shadow-sm transition"
            : "cursor-pointer rounded-full px-2.5 py-1 text-slate-200 transition hover:text-white"
        }
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("am")}
        aria-pressed={lang === "am"}
        className={
          lang === "am"
            ? "cursor-pointer rounded-full bg-white px-2.5 py-1 text-[#0a1a2f] shadow-sm transition"
            : "cursor-pointer rounded-full px-2.5 py-1 text-slate-200 transition hover:text-white"
        }
      >
        አማ
      </button>
    </div>
  );
}
