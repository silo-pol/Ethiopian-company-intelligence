import { NextResponse } from "next/server";
import { getAllProfiles, getProfile, makeSeedProfile, saveProfile } from "@/lib/store";
import { slugify, stripPersonalDetails } from "@/lib/normalize";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") ?? undefined;
  const sector = searchParams.get("sector") ?? undefined;
  const companies = await getAllProfiles({ query, sector });
  return NextResponse.json({ companies });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      amharicName?: string;
      aliases?: string[] | string;
      sector?: string;
      slug?: string;
    };
    const name = stripPersonalDetails(String(body.name ?? "")).trim();
    if (name.length < 2) {
      return NextResponse.json({ error: "Company name must be at least 2 characters." }, { status: 400 });
    }
    const slug = slugify(body.slug?.trim() || name);
    if (!slug) {
      return NextResponse.json({ error: "Could not derive a valid slug from company name." }, { status: 400 });
    }
    const existing = await getProfile(slug);
    if (existing) {
      return NextResponse.json({ error: `A company with slug "${slug}" already exists.` }, { status: 409 });
    }

    const rawAliases = Array.isArray(body.aliases)
      ? body.aliases
      : typeof body.aliases === "string"
        ? body.aliases.split(",")
        : [];
    const aliases = [...new Set(rawAliases.map((a) => stripPersonalDetails(String(a)).trim()).filter(Boolean))];
    const amharicName = stripPersonalDetails(String(body.amharicName ?? "")).trim();
    const sector = stripPersonalDetails(String(body.sector ?? "")).trim() || "Uncategorised";

    const profile = makeSeedProfile({ slug, name, amharicName, aliases, sector });
    await saveProfile(profile);
    return NextResponse.json({ company: profile }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save company." },
      { status: 500 },
    );
  }
}
