import { BuildClient } from "@/components/BuildClient";
import { getRecentBuildLogs } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function BuildPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  const [{ name }, initialLogs] = await Promise.all([searchParams, getRecentBuildLogs(12)]);
  return <BuildClient initialName={name ?? ""} initialLogs={initialLogs} />;
}
