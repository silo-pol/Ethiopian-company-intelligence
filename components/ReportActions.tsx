"use client";

import type { CompanyProfile } from "@/lib/types";
import { profileToCsv } from "@/lib/trust";
import { useLang } from "./LanguageProvider";

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ReportActions({ profile }: { profile: CompanyProfile }) {
  const { tr } = useLang();

  function exportJson() {
    triggerDownload(
      `${profile.slug}-supplier-check.json`,
      JSON.stringify(profile, null, 2),
      "application/json;charset=utf-8",
    );
  }

  function exportCsv() {
    // Prepend UTF-8 BOM so Amharic renders cleanly in Excel.
    const bom = "\uFEFF";
    triggerDownload(
      `${profile.slug}-supplier-check.csv`,
      bom + profileToCsv(profile),
      "text/csv;charset=utf-8",
    );
  }

  return (
    <div className="no-print flex flex-wrap gap-2">
      <button type="button" onClick={exportCsv} className="btn glass !px-4 !py-2 text-sm text-white hover:bg-white/16">
        <span aria-hidden>⬇</span> {tr("exportCsv")}
      </button>
      <button type="button" onClick={exportJson} className="btn glass !px-4 !py-2 text-sm text-white hover:bg-white/16">
        <span aria-hidden>{`{}`}</span> {tr("exportJson")}
      </button>
      <button type="button" onClick={() => window.print()} className="btn btn-gold !px-4 !py-2 text-sm shrink-0">
        <span aria-hidden>🖨</span> {tr("printPdf")}
      </button>
    </div>
  );
}
