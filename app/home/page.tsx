import { getAllProfiles } from "@/lib/store";
import { IntelligenceHome } from "@/components/home/intelligence-home";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const companies = await getAllProfiles();
  return <IntelligenceHome companies={companies} />;
}
