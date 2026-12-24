"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { factCount, type CompanyProfile, type Fact, type FactField } from "@/lib/types";
import { matchesQuery } from "@/lib/normalize";
import { translateSector } from "@/lib/i18n";
import { CompanyCard } from "@/components/companies/company-card";
import { CompanyLogo } from "@/components/branding/company-logo";
import { useLang } from "@/components/LanguageProvider";

function sectorIcon(sector: string) {
  const s = sector.toLowerCase();
  if (s.includes("beverage")) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M8 3h8l-1 10a3 3 0 0 1-3 2.7A3 3 0 0 1 9 13L8 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 15.7V21M8.5 21h7M8.5 7.5h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (s.includes("cement") || s.includes("construction")) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M3 20h18M5 20V9l5-3v14M10 20V5l9 4v11" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M13 13h3M13 16h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="5.5" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="18.5" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10.8 7.8 6.8 15.8M13.2 7.8l4 8M8 18h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

interface FeedItem {
  company: CompanyProfile;
  kind: "news" | "hiring" | "expansion";
  fact: Fact;
}

export function IntelligenceHome({ companies }: { companies: CompanyProfile[] }) {
  const { lang, tr } = useLang();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const sectors = useMemo(() => {
    const map = new Map<string, CompanyProfile[]>();
    for (const c of companies) {
      const list = map.get(c.sector) ?? [];
      list.push(c);
      map.set(c.sector, list);
    }
    return [...map.entries()].map(([name, list]) => ({
      name,
      count: list.length,
      builtCount: list.filter((c) => c.status === "built").length,
      factsCount: list.reduce((n, c) => n + factCount(c), 0),
    }));
  }, [companies]);

  const totalFacts = useMemo(
    () => companies.reduce((n, c) => n + factCount(c), 0),
    [companies],
  );
  const builtProfiles = useMemo(
    () => companies.filter((c) => c.status === "built").length,
    [companies],
  );

  const feedItems = useMemo<FeedItem[]>(() => {
    const kinds: ("news" | "hiring" | "expansion")[] = ["news", "hiring", "expansion"];
    const items = companies.flatMap((company) =>
      kinds.flatMap((kind) =>
        company.facts[kind as FactField].map((fact) => ({ company, kind, fact })),
      ),
    );
    // Keep dated items newest-first; push "unknown" dates to the bottom.
    items.sort((a, b) => {
      const aKnown = /^\d{4}-\d{2}-\d{2}$/.test(a.fact.sourceDate);
      const bKnown = /^\d{4}-\d{2}-\d{2}$/.test(b.fact.sourceDate);
      if (aKnown && !bKnown) return -1;
      if (!aKnown && bKnown) return 1;
      return b.fact.sourceDate.localeCompare(a.fact.sourceDate);
    });
    return items.slice(0, 6);
  }, [companies]);

  const matchedCompanies = useMemo(() => {
    if (!query.trim()) return companies.slice(0, 6);
    return companies
      .filter((c) => matchesQuery(query, [c.name, c.amharicName, c.sector, ...c.aliases]))
      .slice(0, 6);
  }, [companies, query]);

  function onSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/discover?q=${encodeURIComponent(q)}` : "/discover");
  }

  return (
    <div className="container-eci space-y-12 py-8 sm:py-10">
      {/* ---------- Welcome + integrated search ---------- */}
      <section className="hero-mesh rounded-[24px] px-6 py-9 text-[#F4F7FA] shadow-xl shadow-black/15 sm:px-10 sm:py-12">
        <div className="relative z-10 max-w-3xl">
          <p className="eyebrow text-[#56D6C2]">{tr("homeEyebrow")}</p>
          <h1 className="mt-2.5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[2.65rem]">
            {tr("homeTitle")}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A8B8C8] sm:text-base">
            {tr("homeSubtitle")}
          </p>

          <form onSubmit={onSearchSubmit} className="mt-7 flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">{tr("homeSearchPlaceholder")}</span>
              <span
                aria-hidden
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A8B8C8]"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                  <path d="m20 20-3.8-3.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr("homeSearchPlaceholder")}
                className="w-full rounded-xl border border-white/15 bg-[#071421]/80 py-3.5 pl-11 pr-4 text-sm text-[#F4F7FA] placeholder-[#A8B8C8]/75 outline-none transition focus:border-[#19C6AD] focus:ring-2 focus:ring-[#19C6AD]/25 sm:text-base"
              />
            </label>
            <button type="submit" className="btn btn-gold shrink-0 !rounded-xl !px-6 !py-3.5 text-sm">
              {lang === "am" ? "ፈልግ" : "Search"} →
            </button>
          </form>

          {/* Real intelligence overview metrics */}
          <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="glass rounded-xl px-4 py-3.5">
              <dt className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                {tr("homeStatCompanies")}
              </dt>
              <dd className="mt-1 text-2xl font-extrabold tabular-nums text-[#F4F7FA]">
                {companies.length}
              </dd>
            </div>
            <div className="glass rounded-xl px-4 py-3.5">
              <dt className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                {tr("homeStatSectors")}
              </dt>
              <dd className="mt-1 text-2xl font-extrabold tabular-nums text-[#F4F7FA]">
                {sectors.length}
              </dd>
            </div>
            <div className="glass rounded-xl px-4 py-3.5">
              <dt className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                {tr("homeStatFacts")}
              </dt>
              <dd className="mt-1 text-2xl font-extrabold tabular-nums text-[#56D6C2]">
                {totalFacts > 0 ? totalFacts : "—"}
              </dd>
              {totalFacts === 0 && (
                <p className="mt-0.5 text-[0.68rem] text-[#A8B8C8]">
                  {lang === "am" ? "መረጃ እስኪሰበሰብ" : "Awaiting seed run"}
                </p>
              )}
            </div>
            <div className="glass rounded-xl px-4 py-3.5">
              <dt className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                {tr("homeStatUpdated")}
              </dt>
              <dd className="mt-1 text-2xl font-extrabold tabular-nums text-[#E7B64F]">
                {builtProfiles > 0 ? `${builtProfiles}/${companies.length}` : `0/${companies.length}`}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ---------- Featured companies ---------- */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-[var(--pine)]">
              {query.trim()
                ? lang === "am" ? "የፍለጋ ውጤቶች" : "Matching results"
                : lang === "am" ? "ማውጫ" : "Directory"}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--foreground)]">
              {query.trim() ? `“${query.trim()}”` : tr("homeFeaturedTitle")}
            </h2>
          </div>
          <Link href="/discover" className="btn btn-ghost !py-2 text-xs">
            {tr("homeViewAll")} ({companies.length}) →
          </Link>
        </div>

        {matchedCompanies.length === 0 ? (
          <div className="card mt-5 border-dashed p-8 text-center">
            <p className="font-bold text-[var(--foreground)]">
              {tr("noProfileYet")} “{query}”.
            </p>
            <p className="mt-1.5 text-sm text-[var(--muted)]">
              {lang === "am"
                ? "ይህን ኩባንያ በቀጥታ ከሕዝባዊ ምንጮች ለመገንባት የቀጥታ ገንቢውን ይጠቀሙ።"
                : "Build a sourced profile live from public sources."}
            </p>
            <Link
              href={`/build?name=${encodeURIComponent(query.trim())}`}
              className="btn btn-primary mt-4 text-sm"
            >
              {tr("navBuild")} →
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matchedCompanies.map((c) => (
              <CompanyCard key={c.slug} company={c} />
            ))}
          </div>
        )}
      </section>

      {/* ---------- Explore by sector ---------- */}
      <section id="sectors" className="scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-[var(--pine)]">{tr("navSectors")}</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--foreground)]">
              {tr("homeSectorTitle")}
            </h2>
          </div>
          <Link href="/compare" className="btn btn-ghost !py-2 text-xs">
            {tr("navCompare")} →
          </Link>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {sectors.map((s) => (
            <Link
              key={s.name}
              href={`/discover?sector=${encodeURIComponent(s.name)}`}
              className="card card-hover group flex flex-col p-6"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--mint)] text-[var(--pine-dark)] ring-1 ring-[var(--primary)]/20">
                  {sectorIcon(s.name)}
                </span>
                <span className="chip chip-neutral data-label">
                  {s.count} {tr("companiesWord")}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold tracking-tight text-[var(--foreground)] group-hover:text-[var(--pine-dark)]">
                {translateSector(s.name, lang)}
              </h3>
              <p className="mt-1.5 text-xs text-[var(--muted)]">
                {s.factsCount > 0
                  ? `${s.factsCount} ${tr("sourcedFactsWord")} · ${s.builtCount}/${s.count} built`
                  : lang === "am"
                    ? `${s.count} ኩባንያዎች ተመዝግበዋል`
                    : `${s.count} tracked companies · awaiting extraction`}
              </p>
              <span className="mt-4 inline-flex items-center text-xs font-semibold text-[var(--pine-dark)]">
                {lang === "am" ? "ዘርፉን ያስሱ →" : "Explore sector →"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Recent business intelligence ---------- */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-[var(--pine)]">{tr("trackerEyebrow")}</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--foreground)]">
              {tr("homeFeedTitle")}
            </h2>
          </div>
          <Link href="/tracker" className="btn btn-ghost !py-2 text-xs">
            {tr("navTracker")} →
          </Link>
        </div>

        {feedItems.length === 0 ? (
          <div className="card mt-5 flex flex-col items-start justify-between gap-5 border-dashed p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-[var(--foreground)]">
                {lang === "am"
                  ? "እስካሁን የተረጋገጠ የቅርብ ጊዜ ዜና አልተገኘም።"
                  : "No dated business developments tracked yet."}
              </h3>
              <p className="mt-1 max-w-xl text-sm text-[var(--muted)]">
                {lang === "am"
                  ? "ይህ መስመር ከሕዝባዊ ዜናዎች፣ የቅጥር ማስታወቂያዎች እና የማስፋፊያ ምልክቶች ብቻ ይሞላል። ምንም የተፈጠረ መረጃ አይታይም።"
                  : "This feed fills exclusively from dated news, hiring, and expansion facts attached to sourced company profiles. Nothing is fabricated."}
              </p>
            </div>
            <Link href="/build" className="btn btn-primary shrink-0 text-sm">
              {tr("buildLiveCta")}
            </Link>
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]">
            {feedItems.map((item, i) => (
              <li key={i} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start">
                <CompanyLogo name={item.company.name} slug={item.company.slug} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Link
                      href={`/companies/${item.company.slug}`}
                      className="font-bold text-[var(--foreground)] hover:text-[var(--pine-dark)]"
                    >
                      {item.company.name}
                    </Link>
                    <span className="chip chip-sector capitalize">{item.kind}</span>
                    <span className="data-label text-[var(--muted)]">
                      {item.fact.sourceDate === "unknown" ? "date unknown" : item.fact.sourceDate}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--foreground)]">
                    {item.fact.value}
                  </p>
                  <a
                    href={item.fact.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="link-source mt-1.5 inline-block text-xs"
                  >
                    {hostOf(item.fact.sourceUrl)} ↗
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
