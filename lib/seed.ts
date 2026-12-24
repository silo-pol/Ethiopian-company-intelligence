import type { SeedCompany } from "./types";

/**
 * 12 traditional Ethiopian companies: 3 sectors x 4, so sector comparison works.
 * Identity only — NO profile facts are seeded. Facts come from the pipeline
 * (`npm run seed:profiles`) so every fact has a real, dated public source.
 * Amharic names are included only where the spelling is well established.
 */
export const SEED_COMPANIES: SeedCompany[] = [
  // Beverages
  { slug: "bgi-ethiopia", name: "BGI Ethiopia", amharicName: "ቢጂአይ ኢትዮጵያ", aliases: ["BGI Ethiopia PLC", "Brasseries et Glacières Internationales Ethiopia", "St George Beer"], sector: "Beverages" },
  { slug: "heineken-ethiopia", name: "Heineken Ethiopia", amharicName: "ሄይነከን ኢትዮጵያ", aliases: ["Heineken Breweries Share Company", "Heineken Breweries S.C.", "Harar Brewery", "Bedele Brewery"], sector: "Beverages" },
  { slug: "dashen-brewery", name: "Dashen Brewery", amharicName: "ዳሽን ቢራ", aliases: ["Dashen Brewery Share Company", "Dashen Brewery S.C."], sector: "Beverages" },
  { slug: "moha-soft-drinks", name: "MOHA Soft Drinks", amharicName: "ሞሃ", aliases: ["MOHA Soft Drinks Industry S.C.", "Moha Soft Drinks"], sector: "Beverages" },
  // Cement / construction materials
  { slug: "derba-cement", name: "Derba Cement", amharicName: "ደርባ ሲሚንቶ", aliases: ["Derba MIDROC Cement", "Derba Cement PLC"], sector: "Cement & construction materials" },
  { slug: "dangote-cement-ethiopia", name: "Dangote Cement Ethiopia", amharicName: "ዳንጎቴ ሲሚንቶ", aliases: ["Dangote Industries Ethiopia", "Dangote Cement"], sector: "Cement & construction materials" },
  { slug: "habesha-cement", name: "Habesha Cement", amharicName: "ሐበሻ ሲሚንቶ", aliases: ["Habesha Cement Share Company", "Habesha Cement S.C."], sector: "Cement & construction materials" },
  { slug: "national-cement", name: "National Cement", amharicName: "ናሽናል ሲሚንቶ", aliases: ["National Cement Share Company", "National Cement S.C."], sector: "Cement & construction materials" },
  // Groups / manufacturing
  { slug: "midroc-ethiopia", name: "MIDROC Ethiopia", amharicName: "ሚድሮክ ኢትዮጵያ", aliases: ["MIDROC Ethiopia PLC", "Mohammed International Development Research and Organization Companies"], sector: "Groups & manufacturing" },
  { slug: "east-african-holding", name: "East African Holding", amharicName: "ኢስት አፍሪካ ሆልዲንግ", aliases: ["East African Holding S.C.", "East African Group"], sector: "Groups & manufacturing" },
  { slug: "east-african-bottling", name: "East African Bottling", amharicName: "ኢስት አፍሪካ ቦትሊንግ", aliases: ["East African Bottling Share Company", "East African Bottling S.C.", "Coca-Cola Ethiopia bottler"], sector: "Groups & manufacturing" },
  { slug: "repi-soap-detergent", name: "Repi Soap & Detergent", amharicName: "ሬጲ ሳሙና", aliases: ["Repi Soap and Detergent PLC", "Repi-Wilmar"], sector: "Groups & manufacturing" },
];

export const SECTORS = [...new Set(SEED_COMPANIES.map((c) => c.sector))];
