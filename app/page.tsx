import { getAllProfiles } from "@/lib/store";
import { SearchPortal } from "@/components/SearchPortal";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return <SearchPortal companies={getAllProfiles()} />;
}
