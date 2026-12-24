import { getAllProfiles } from "@/lib/store";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ sector?: string }>;
}) {
  const { sector } = await searchParams;
  return (
    <div className="container-eci py-8 sm:py-10">
      <CompareClient companies={await getAllProfiles()} initialSector={sector} />
    </div>
  );
}
