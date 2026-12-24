"use client";

import Link from "next/link";
import { EcosystemVisual } from "./ecosystem-visual";
import { useLang } from "@/components/LanguageProvider";

import type { CompanyProfile } from "@/lib/types";

export function HeroSection({
  companies,
  companyCount,
  sectorCount,
  totalFacts,
}: {
  companies: CompanyProfile[];
  companyCount: number;
  sectorCount: number;
  totalFacts: number;
}) {
  const { tr, lang } = useLang();

  return (
    <section className="hero-mesh relative border-b border-white/10 text-[#F4F7FA]">
      <div className="container-eci relative z-10 grid items-center gap-12 py-16 md:py-20 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-10 lg:py-24">
        <div className="rise-in">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#19C6AD]/30 bg-[#19C6AD]/10 px-3.5 py-1 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#56D6C2]">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#19C6AD]" />
            {tr("landEyebrow")}
          </p>

          <h1 className="mt-6 max-w-xl text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-[#F4F7FA] sm:text-5xl lg:text-[3.5rem]">
            {tr("landHeadline")}
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A8B8C8] sm:text-lg">
            {tr("landSubtitle")}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link href="/home" className="btn btn-gold !px-6 !py-3.5 text-sm sm:text-[0.95rem]">
              {tr("landPrimaryCta")} →
            </Link>
            <a
              href="#how-it-works"
              className="btn glass !px-6 !py-3.5 text-sm text-[#F4F7FA] hover:bg-white/12 sm:text-[0.95rem]"
            >
              {tr("landSecondaryCta")}
            </a>
          </div>

          <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-6">
            <div>
              <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                {tr("homeStatCompanies")}
              </dt>
              <dd className="mt-0.5 text-xl font-bold tabular-nums text-[#F4F7FA]">
                {companyCount}
              </dd>
            </div>
            <div>
              <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                {tr("homeStatSectors")}
              </dt>
              <dd className="mt-0.5 text-xl font-bold tabular-nums text-[#F4F7FA]">
                {sectorCount}
              </dd>
            </div>
            <div>
              <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-[#A8B8C8]">
                {lang === "am" ? "የተረጋገጡ መረጃዎች" : "Evidence mode"}
              </dt>
              <dd className="mt-0.5 text-xl font-bold text-[#56D6C2]">
                {totalFacts > 0 ? `${totalFacts} sourced facts` : "Zero guesswork"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rise-in">
          <EcosystemVisual companies={companies} />
        </div>
      </div>
    </section>
  );
}
