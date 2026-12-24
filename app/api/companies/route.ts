import { NextResponse } from "next/server";
import { getAllProfiles } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ companies: getAllProfiles() });
}
