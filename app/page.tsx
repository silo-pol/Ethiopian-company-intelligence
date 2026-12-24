import { getAllProfiles } from "@/lib/store";
import { LandingPage } from "@/components/landing/landing-page";

export const dynamic = "force-dynamic";

export default async function RootLandingPage() {
  const companies = await getAllProfiles();
  return <LandingPage companies={companies} />;
}
