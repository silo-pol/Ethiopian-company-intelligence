"use client";

import { useLang } from "@/components/LanguageProvider";

const PRINCIPLES = [
  {
    num: "01",
    enTitle: "Evidence-first intelligence",
    amTitle: "በማስረጃ ላይ የተመሠረተ መረጃ",
    enBody:
      "Every company fact is tied to a public source URL, publication date, and supporting quote. If there is no source, it is never displayed.",
    amBody:
      "እያንዳንዱ የኩባንያ መረጃ ከሕዝባዊ ምንጭ አድራሻ፣ ቀን እና ደጋፊ ጥቅስ ጋር ይገናኛል። ምንጭ የሌለው መረጃ በፍጹም አይታይም።",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 3L4 6.5v5.2c0 4.8 3.4 8.6 8 9.8 4.6-1.2 8-5 8-9.8V6.5L12 3Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="m8.8 12.2 2.2 2.2 4.4-4.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    num: "02",
    enTitle: "Ethiopian business discovery",
    amTitle: "የኢትዮጵያ ኩባንያዎች ግኝት",
    enBody:
      "Built for traditional industries often missing online — manufacturers, cement producers, beverage firms, and holding groups — searchable in English and Amharic.",
    amBody:
      "በኢንተርኔት ላይ ብዙ መረጃ ለሌላቸው ባህላዊ ኢንዱስትሪዎች — ማምረቻ፣ ሲሚንቶ፣ መጠጥ እና ሆልዲንግ ግሩፖች — በአማርኛና በእንግሊዝኛ።",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M8.5 11h5M11 8.5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    num: "03",
    enTitle: "Transparent research",
    amTitle: "ግልጽ እና ታማኝ ምርምር",
    enBody:
      "When public sources disagree, we display both values side by side. When a fact is missing, it is honestly labeled “not found in public sources.”",
    amBody:
      "ምንጮች ሲለያዩ ሁለቱንም ጎን ለጎን እናሳያለን። መረጃ ሳይገኝ ሲቀር ከመገመት ይልቅ «በሕዝብ ምንጮች ውስጥ አልተገኘም» እንላለን።",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M4 6h16M4 12h10M4 18h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="18" cy="15" r="3" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    ),
  },
];

export function ValueProposition() {
  const { lang } = useLang();

  return (
    <section id="principles" className="container-eci py-16 md:py-20">
      <div className="max-w-2xl">
        <p className="eyebrow text-[var(--pine)]">
          {lang === "am" ? "ለምን እንደሚታመን" : "Core Principles"}
        </p>
        <h2 className="page-title mt-2">
          {lang === "am"
            ? "ለከፍተኛ የንግድ ውሳኔ የተገነባ ግልጽነት"
            : "Built for teams who verify before they decide."}
        </h2>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {PRINCIPLES.map((p) => (
          <article key={p.num} className="card flex flex-col p-6">
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--mint)] text-[var(--pine-dark)] ring-1 ring-[var(--primary)]/20">
                {p.icon}
              </span>
              <span className="data-label text-[var(--muted)]">{p.num}</span>
            </div>
            <h3 className="mt-5 text-lg font-bold tracking-tight text-[var(--foreground)]">
              {lang === "am" ? p.amTitle : p.enTitle}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
              {lang === "am" ? p.amBody : p.enBody}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
