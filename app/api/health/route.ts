import { NextResponse } from "next/server";
import { configStatus, getAllProfiles, getDatabaseHealth } from "@/lib/store";
import { factCount } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Reports server, database & search configuration — never exposes secrets. */
export async function GET() {
  const [profiles, database] = await Promise.all([getAllProfiles(), getDatabaseHealth()]);
  return NextResponse.json({
    ok: true,
    ...configStatus(),
    database,
    companies: profiles.length,
    builtProfiles: profiles.filter((p) => p.status === "built").length,
    totalSourcedFacts: profiles.reduce((n, p) => n + factCount(p), 0),
  });
}
