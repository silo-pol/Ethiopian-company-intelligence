import { NextResponse } from "next/server";
import { getRecentBuildLogs } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const rawLimit = Number(new URL(req.url).searchParams.get("limit") ?? "15");
  const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, Math.floor(rawLimit))) : 15;
  const builds = await getRecentBuildLogs(limit);
  return NextResponse.json({ builds });
}
