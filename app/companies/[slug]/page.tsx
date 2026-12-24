import { notFound } from "next/navigation";
import { getProfile } from "@/lib/store";
import { ProfileView } from "@/components/ProfileView";

export const dynamic = "force-dynamic";

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = await getProfile(slug);
  if (!profile) notFound();
  return <ProfileView profile={profile} />;
}
