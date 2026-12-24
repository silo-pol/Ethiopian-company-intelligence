import { NextResponse } from "next/server";
import { configStatus, getAllProfiles } from "@/lib/store";
import { factCount } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Reports configuration (search provider: exa / tavily-key / tavily-keyless) — never exposes keys. */
export async function GET() {
  const profiles = getAllProfiles();
  return NextResponse.json({
    ok: true,
    ...configStatus(),
    companies: profiles.length,
    builtProfiles: profiles.filter((p) => p.status === "built").length,
    totalSourcedFacts: profiles.reduce((n, p) => n + factCount(p), 0),
  });
}
