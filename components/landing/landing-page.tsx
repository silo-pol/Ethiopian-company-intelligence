import { HeroSection } from "./hero-section";
import { ValueProposition } from "./value-proposition";
import { FeaturedCompanies } from "./featured-companies";
import { HowItWorks } from "./how-it-works";
import { FinalCta } from "./final-cta";
import { factCount, type CompanyProfile } from "@/lib/types";

export function LandingPage({ companies }: { companies: CompanyProfile[] }) {
  const sectorCount = new Set(companies.map((c) => c.sector)).size;
  const totalFacts = companies.reduce((n, c) => n + factCount(c), 0);

  return (
    <div>
      <HeroSection
        companies={companies}
        companyCount={companies.length}
        sectorCount={sectorCount}
        totalFacts={totalFacts}
      />
      <ValueProposition />
      <HowItWorks />
      <FeaturedCompanies companies={companies} />
      <FinalCta />
    </div>
  );
}
