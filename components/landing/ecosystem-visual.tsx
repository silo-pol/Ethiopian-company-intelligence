"use client";

import { CompanyLogo } from "@/components/branding/company-logo";

/**
 * Original SVG + floating identity composition representing Ethiopia's
 * interconnected corporate ecosystem. Abstracted geographical contour of
 * Ethiopia behind real company nodes from our directory — no generic AI art.
 */
export function EcosystemVisual() {
  return (
    <div
      className="relative mx-auto w-full max-w-[540px] select-none"
      aria-label="Illustration of interconnected Ethiopian companies linked to public evidence sources"
    >
      {/* Subtle outer frame */}
      <div className="relative aspect-[5/4.4] w-full overflow-hidden rounded-[24px] border border-white/12 bg-[#0B1C2E]/85 shadow-2xl shadow-black/40 backdrop-blur-sm">
        {/* Background dot lattice */}
        <svg
          viewBox="0 0 500 440"
          className="h-full w-full"
          fill="none"
          aria-hidden
        >
          <defs>
            <pattern id="eco-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1.2" fill="#56D6C2" fillOpacity="0.14" />
            </pattern>
            <radialGradient id="eco-glow" cx="52%" cy="48%" r="52%">
              <stop offset="0%" stopColor="#19C6AD" stopOpacity="0.22" />
              <stop offset="70%" stopColor="#19C6AD" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#0B1C2E" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="eco-edge-teal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#19C6AD" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#56D6C2" stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id="eco-edge-gold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E7B64F" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#19C6AD" stopOpacity="0.35" />
            </linearGradient>
          </defs>

          <rect width="500" height="440" fill="url(#eco-dots)" />
          <rect width="500" height="440" fill="url(#eco-glow)" />

          {/* Abstracted geographic contour of Ethiopia (stylized polygon) */}
          <path
            d="M126 112 L182 88 L244 76 L296 92 L322 138 L374 166 L418 192 L392 248 L338 292 L292 330 L248 352 L198 340 L146 312 L106 270 L88 214 L106 164 Z"
            fill="#10253A"
            fillOpacity="0.6"
            stroke="#56D6C2"
            strokeOpacity="0.22"
            strokeWidth="1.5"
            strokeDasharray="4 5"
          />

          {/* Subtle latitude/longitude hairlines */}
          <line x1="60" y1="220" x2="440" y2="220" stroke="#ffffff" strokeOpacity="0.06" />
          <line x1="250" y1="40" x2="250" y2="400" stroke="#ffffff" strokeOpacity="0.06" />

          {/* Interconnected relationship arcs */}
          <g strokeLinecap="round">
            <path d="M250 218 Q186 150 132 134" stroke="url(#eco-edge-gold)" strokeWidth="2" />
            <path d="M250 218 Q322 152 368 128" stroke="url(#eco-edge-teal)" strokeWidth="1.8" />
            <path d="M250 218 Q174 268 122 308" stroke="url(#eco-edge-teal)" strokeWidth="1.6" strokeDasharray="5 5" />
            <path d="M250 218 Q336 266 376 300" stroke="url(#eco-edge-gold)" strokeWidth="1.6" />
            <path d="M132 134 Q246 98 368 128" stroke="#56D6C2" strokeOpacity="0.25" strokeWidth="1.2" />
            <path d="M122 308 Q250 344 376 300" stroke="#56D6C2" strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="3 5" />
          </g>

          {/* Subtle Addis Ababa central hub ring */}
          <circle cx="250" cy="218" r="36" stroke="#19C6AD" strokeOpacity="0.28" strokeWidth="1.2" />
          <circle cx="250" cy="218" r="20" fill="#19C6AD" fillOpacity="0.16" stroke="#19C6AD" strokeWidth="1.8" />
          <circle cx="250" cy="218" r="5.5" fill="#E7B64F" />

          {/* Secondary satellite nodes */}
          <circle cx="132" cy="134" r="6" fill="#19C6AD" />
          <circle cx="368" cy="128" r="5.5" fill="#56D6C2" />
          <circle cx="122" cy="308" r="5" fill="#E7B64F" />
          <circle cx="376" cy="300" r="6" fill="#19C6AD" />
          <circle cx="204" cy="96" r="3.5" fill="#56D6C2" fillOpacity="0.7" />
          <circle cx="316" cy="284" r="3.5" fill="#E7B64F" fillOpacity="0.7" />
        </svg>

        {/* Floating company identity card 1 */}
        <div className="float-gentle absolute left-4 top-5 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#10253A]/95 px-3 py-2 shadow-xl shadow-black/35 backdrop-blur-md sm:left-6 sm:top-6">
          <CompanyLogo name="BGI Ethiopia" slug="bgi-ethiopia" size="sm" />
          <div className="leading-tight">
            <div className="text-xs font-bold text-[#F4F7FA]">BGI Ethiopia</div>
            <div className="text-[0.65rem] text-[#56D6C2]">Beverages · ቢጂአይ</div>
          </div>
        </div>

        {/* Floating company identity card 2 */}
        <div className="float-gentle-delay absolute right-4 top-12 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#10253A]/95 px-3 py-2 shadow-xl shadow-black/35 backdrop-blur-md sm:right-6">
          <CompanyLogo name="Derba Cement" slug="derba-cement" size="sm" />
          <div className="leading-tight">
            <div className="text-xs font-bold text-[#F4F7FA]">Derba Cement</div>
            <div className="text-[0.65rem] text-[#E7B64F]">Cement · ደርባ</div>
          </div>
        </div>

        {/* Floating central hub label */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 translate-y-6 rounded-full border border-[#19C6AD]/40 bg-[#071421]/92 px-3 py-1 text-[0.68rem] font-semibold tracking-wide text-[#56D6C2] shadow-lg">
          Public Sources · Addis Ababa
        </div>

        {/* Floating company identity card 3 */}
        <div className="float-gentle-delay absolute bottom-14 left-4 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#10253A]/95 px-3 py-2 shadow-xl shadow-black/35 backdrop-blur-md sm:left-6">
          <CompanyLogo name="Dashen Brewery" slug="dashen-brewery" size="sm" />
          <div className="leading-tight">
            <div className="text-xs font-bold text-[#F4F7FA]">Dashen Brewery</div>
            <div className="text-[0.65rem] text-[#A8B8C8]">Beverages · ዳሽን ቢራ</div>
          </div>
        </div>

        {/* Floating evidence indicator pill */}
        <div className="float-gentle absolute bottom-5 right-4 max-w-[210px] rounded-xl border border-[#E7B64F]/35 bg-[#071421]/95 px-3 py-2 shadow-xl shadow-black/40 sm:right-6">
          <div className="flex items-center gap-1.5 text-[0.66rem] font-semibold text-[#E7B64F]">
            <span aria-hidden className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#E7B64F]" />
            Evidence Rule
          </div>
          <p className="mt-0.5 text-[0.66rem] leading-snug text-[#A8B8C8]">
            Every fact requires a source URL, date &amp; verbatim quote.
          </p>
        </div>
      </div>
    </div>
  );
}
