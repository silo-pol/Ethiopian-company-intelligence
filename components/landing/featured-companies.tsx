"use client";

import Link from "next/link";
import type { CompanyProfile } from "@/lib/types";
import { CompanyCard } from "@/components/companies/company-card";
import { useLang } from "@/components/LanguageProvider";

export function FeaturedCompanies({ companies }: { companies: CompanyProfile[] }) {
  const { tr, lang } = useLang();

  // Select up to 6 diverse companies across sectors from the real database.
  const featured = companies.slice(0, 6);

  return (
    <section id="featured" className="container-eci py-16 md:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="eyebrow text-[var(--pine)]">
            {lang === "am" ? "በማውጫው ውስጥ" : "Featured Companies"}
          </p>
          <h2 className="page-title mt-2">
            {lang === "am"
              ? "የኢትዮጵያን ኢኮኖሚ የሚመሩ ኩባንያዎች"
              : "Profiles across Ethiopia’s core industries."}
          </h2>
        </div>
        <Link href="/discover" className="btn btn-ghost">
          {tr("landExploreAll")} →
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((c) => (
          <CompanyCard key={c.slug} company={c} />
        ))}
      </div>
    </section>
  );
}
