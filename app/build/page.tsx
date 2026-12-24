import { BuildClient } from "@/components/BuildClient";

export const dynamic = "force-dynamic";

export default async function BuildPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  const { name } = await searchParams;
  return <BuildClient initialName={name ?? ""} />;
}
