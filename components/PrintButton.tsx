"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="btn btn-gold no-print shrink-0">
      <span aria-hidden>🖨</span> Print / save PDF
    </button>
  );
}
