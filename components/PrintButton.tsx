"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="no-print rounded-full bg-[#0b5d43] px-4 py-2 font-semibold text-white"
    >
      🖨 Print / save PDF
    </button>
  );
}
