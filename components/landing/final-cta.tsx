"use client";

import Link from "next/link";
import { useLang } from "@/components/LanguageProvider";
import { CompanyIntelligenceMark } from "@/components/branding/company-intelligence-mark";

export function FinalCta() {
  const { tr, lang } = useLang();

  return (
    <section className="container-eci py-16 md:py-20">
      <div className="hero-mesh rounded-[24px] px-6 py-12 text-center text-[#F4F7FA] shadow-xl shadow-black/20 sm:px-12 sm:py-14">
        <div className="relative z-10 mx-auto max-w-2xl">
          <div className="mb-5 flex justify-center">
            <CompanyIntelligenceMark size={48} variant="teal" />
          </div>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            {tr("landFinalHeadline")}
          </h2>
          <p className="mt-3.5 text-sm leading-relaxed text-[#A8B8C8] sm:text-base">
            {lang === "am"
              ? "ለባንኮች፣ ለባለሀብቶች፣ ለአቅራቢዎች፣ ለጋዜጠኞች እና ለተመራማሪዎች የተገነባ።"
              : "Designed for banks, investors, procurement teams, journalists, and researchers vetting Ethiopian businesses."}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/home" className="btn btn-gold !px-7 !py-3.5 text-sm sm:text-[0.95rem]">
              {tr("landFinalCta")} →
            </Link>
            <Link href="/build" className="btn glass !px-6 !py-3.5 text-sm text-[#F4F7FA] hover:bg-white/12">
              {tr("navBuild")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
