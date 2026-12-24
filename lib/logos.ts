export interface CompanyLogoMeta {
  src: string;
  /** Light tile for dark/transparent marks; dark tile for white-ink marks. */
  surface: "light" | "dark";
  source: string;
}

/**
 * Verified official logo assets stored locally under /public/logos/.
 * Documented in public/logos/SOURCES.md.
 * Companies without a verified standalone official logo fall back cleanly
 * to the styled monogram in <CompanyLogo />.
 */
export const COMPANY_LOGOS: Record<string, CompanyLogoMeta> = {
  "bgi-ethiopia": {
    src: "/logos/bgi-ethiopia.svg",
    surface: "light",
    source: "https://bgiethiopia.com/logo-small.svg",
  },
  "dashen-brewery": {
    src: "/logos/dashen-brewery.webp",
    surface: "light",
    source: "https://dashenbreweries.com/wp-content/uploads/2026/02/dashen-beer-logo.webp",
  },
  "heineken-ethiopia": {
    src: "/logos/heineken-ethiopia.webp",
    surface: "light",
    source: "https://www.heinekenethiopia.com/wp-content/uploads/2023/10/HEINEKEN-Ethiopia-Logo-Refreshed-transparent-1-scaled.webp",
  },
  "moha-soft-drinks": {
    src: "/logos/moha-soft-drinks.png",
    surface: "light",
    source: "https://mohasoftdrinks.com/wp-content/uploads/Moha-Soft-Drinks-Industry-Addis-Ababa-Ethiopia-Logo.png",
  },
  "derba-cement": {
    src: "/logos/derba-cement.png",
    surface: "light",
    source: "https://www.derbacement.com/gallery/derba_logo.png",
  },
  "dangote-cement-ethiopia": {
    src: "/logos/dangote-cement-ethiopia.svg",
    surface: "light",
    source: "https://en.wikipedia.org/wiki/File:Dangote_Group_Logo.svg",
  },
  "habesha-cement": {
    src: "/logos/habesha-cement.png",
    surface: "light",
    source: "https://habeshacement.com/wp-content/uploads/2021/11/logo-removebg-preview.png",
  },
  "national-cement": {
    src: "/logos/national-cement.png",
    surface: "light",
    source: "https://nationalcementsc.com/images/NCSC-Logo-rev-small.png",
  },
  "midroc-ethiopia": {
    src: "/logos/midroc-ethiopia.png",
    surface: "light",
    source: "https://en.wikipedia.org/wiki/File:MIDROC_(logo).png",
  },
  "east-african-holding": {
    src: "/logos/east-african-holding.png",
    surface: "light",
    source: "https://www.eastafricanholding.com",
  },
};

export function getCompanyLogo(slug: string): CompanyLogoMeta | null {
  return COMPANY_LOGOS[slug] ?? null;
}
