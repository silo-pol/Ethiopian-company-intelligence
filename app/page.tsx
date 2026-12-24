import { getAllProfiles } from "@/lib/store";
import { SearchPortal } from "@/components/SearchPortal";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  return <SearchPortal companies={await getAllProfiles()} />;
}
