"use client";

import { useLang } from "@/components/LanguageProvider";

const STEPS = [
  {
    num: "01",
    enTitle: "Discover a company",
    amTitle: "ኩባንያ ይፈልጉ",
    enBody:
      "Search existing profiles in English or Amharic with alias normalization, or enter any new Ethiopian company name to start a live build.",
    amBody:
      "ነባር መረጃዎችን በእንግሊዝኛ ወይም በአማርኛ ይፈልጉ፣ ወይም አዲስ የኢትዮጵያ ኩባንያ ስም አስገብተው ቀጥታ ምርምር ይጀምሩ።",
  },
  {
    num: "02",
    enTitle: "Gather public sources",
    amTitle: "ሕዝባዊ ምንጮችን ይሰብስቡ",
    enBody:
      "The pipeline searches public news, official sites, and business records, extracts structured facts with Gemini, and strips personal contact details.",
    amBody:
      "ስርዓቱ ሕዝባዊ ዜናዎችን እና ይፋዊ ድረ-ገጾችን ይፈልጋል፣ በGemini መረጃ ያወጣል፣ የግል ስልክ ቁጥሮችንም ያስወግዳል።",
  },
  {
    num: "03",
    enTitle: "Explore sourced intelligence",
    amTitle: "የተረጋገጠ መረጃን ያስሱ",
    enBody:
      "Inspect quotes, dates, and URLs, compare competitors side by side, trace ownership links, or export a printable supplier check report.",
    amBody:
      "ጥቅሶችን፣ ቀኖችን እና አድራሻዎችን ይመርምሩ፣ ተወዳዳሪዎችን ያወዳድሩ፣ የባለቤትነት ትስስርን ይዩ ወይም የአቅራቢ ፍተሻ ያውርዱ።",
  },
];

export function HowItWorks() {
  const { lang } = useLang();

  return (
    <section
      id="how-it-works"
      className="border-y border-[var(--border)] bg-[var(--surface)]/65 py-16 md:py-20"
    >
      <div className="container-eci">
        <div className="max-w-2xl">
          <p className="eyebrow text-[var(--pine)]">
            {lang === "am" ? "አሠራር" : "How It Works"}
          </p>
          <h2 className="page-title mt-2">
            {lang === "am"
              ? "ከሕዝባዊ ምንጭ እስከ ተረጋገጠ መረጃ — በሦስት እርምጃ"
              : "From scattered public records to a decision-ready profile."}
          </h2>
        </div>

        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, idx) => (
            <li key={s.num} className="card relative flex flex-col p-6">
              <div className="flex items-center gap-3">
                <span className="data-label grid h-9 w-9 place-items-center rounded-full bg-[#071421] font-bold text-[#19C6AD] ring-1 ring-[#19C6AD]/30 dark:bg-[#19C6AD] dark:text-[#071421]">
                  {s.num}
                </span>
                {idx < STEPS.length - 1 && (
                  <span aria-hidden className="hidden h-px flex-1 bg-[var(--border)] md:block" />
                )}
              </div>
              <h3 className="mt-5 text-lg font-bold tracking-tight text-[var(--foreground)]">
                {lang === "am" ? s.amTitle : s.enTitle}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
                {lang === "am" ? s.amBody : s.enBody}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
