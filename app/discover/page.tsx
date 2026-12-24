import { getAllProfiles } from "@/lib/store";
import { SearchPortal } from "@/components/SearchPortal";

export const dynamic = "force-dynamic";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sector?: string }>;
}) {
  const { q, sector } = await searchParams;
  const companies = await getAllProfiles();
  return (
    <div className="container-eci py-8 sm:py-10">
      <SearchPortal
        companies={companies}
        initialQuery={q ?? ""}
        initialSector={sector ?? "All sectors"}
      />
    </div>
  );
}
