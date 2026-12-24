"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CompanyLogo } from "@/components/branding/company-logo";
import { useLang } from "@/components/LanguageProvider";
import type { CompanyProfile } from "@/lib/types";
import {
  ETHIOPIA_CITIES,
  ETHIOPIA_PATH,
  NETWORK_CORRIDORS,
  corridorPath,
  extractCompanyLocations,
  rankCitiesByCompanies,
  type CompanyCityEvidence,
  type EthiopiaCity,
} from "@/lib/ethiopia-geo";

type MapView = "network" | "locations";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

/**
 * Refined Ethiopia-wide Corporate Intelligence Network visualization.
 *
 * View 1: "Ethiopia Network" — illustrative geographic coverage concept
 *         connecting 10 major Ethiopian cities on a real GeoJSON silhouette.
 * View 2: "Company Locations" — strictly evidence-backed view plotting only
 *         companies whose `headquarters` or `locations` facts carry a source URL.
 */
export function EcosystemVisual({ companies = [] }: { companies?: CompanyProfile[] }) {
  const { lang } = useLang();
  const isAm = lang === "am";

  const [view, setView] = useState<MapView>("network");
  const [activeCityId, setActiveCityId] = useState<string | null>(null);
  const [selectedEvidence, setSelectedEvidence] = useState<CompanyCityEvidence | null>(null);

  const cityById = useMemo(
    () => new Map(ETHIOPIA_CITIES.map((c) => [c.id, c])),
    [],
  );

  const locationEvidence = useMemo(
    () => extractCompanyLocations(companies),
    [companies],
  );

  const evidenceByCity = useMemo(() => {
    const map = new Map<string, CompanyCityEvidence[]>();
    for (const c of ETHIOPIA_CITIES) map.set(c.id, []);
    for (const ev of locationEvidence) {
      map.get(ev.cityId)?.push(ev);
    }
    return map;
  }, [locationEvidence]);

  const rankedCities = useMemo(
    () => rankCitiesByCompanies(companies),
    [companies],
  );

  // Pick multi-branch arcs ONLY for companies with 2+ verified cities.
  const multiBranchArcs = useMemo(() => {
    const byCompany = new Map<string, CompanyCityEvidence[]>();
    for (const ev of locationEvidence) {
      const list = byCompany.get(ev.company.slug) ?? [];
      list.push(ev);
      byCompany.set(ev.company.slug, list);
    }
    const arcs: { id: string; slug: string; d: string }[] = [];
    for (const [slug, list] of byCompany) {
      if (list.length < 2) continue;
      for (let i = 0; i < list.length - 1; i++) {
        const a = cityById.get(list[i].cityId);
        const b = cityById.get(list[i + 1].cityId);
        if (a && b) arcs.push({ id: `${slug}-${i}`, slug, d: corridorPath(a, b, -18) });
      }
    }
    return arcs;
  }, [locationEvidence, cityById]);

  const activeCity: EthiopiaCity | null = activeCityId ? cityById.get(activeCityId) ?? null : null;
  const activeCityEvidence = activeCity ? evidenceByCity.get(activeCity.id) ?? [] : [];

  // Keep only 2 tasteful floating company cards in the default Network view
  // so Ethiopia stays the clear central hero element.
  const floatingCards = useMemo(() => {
    const preferred = ["bgi-ethiopia", "derba-cement"];
    const picked: CompanyProfile[] = [];
    for (const slug of preferred) {
      const found = companies.find((c) => c.slug === slug);
      if (found) picked.push(found);
    }
    if (picked.length < 2) {
      for (const c of companies) {
        if (!picked.some((p) => p.slug === c.slug)) picked.push(c);
        if (picked.length === 2) break;
      }
    }
    return picked;
  }, [companies]);

  const hasVerifiedLocations = locationEvidence.length > 0;

  function switchView(next: MapView) {
    setView(next);
    setSelectedEvidence(null);
    if (next === "locations") setActiveCityId(null);
  }

  return (
    <div
      className="relative mx-auto w-full max-w-[650px] select-none"
      aria-label={
        isAm
          ? "የኢትዮጵያ ዋና ዋና ከተሞች እና የተረጋገጡ ኩባንያዎች መገኛ ካርታ"
          : "Interactive Ethiopia-wide corporate intelligence network map"
      }
    >
      {/* Subtle view toggle header above frame */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div
          role="tablist"
          aria-label={isAm ? "የካርታ እይታ ይምረጡ" : "Map view selector"}
          className="inline-flex rounded-full border border-white/14 bg-[#0B1C2E]/85 p-1 backdrop-blur-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "network"}
            aria-pressed={view === "network"}
            onClick={() => switchView("network")}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              view === "network"
                ? "bg-[#19C6AD]/22 text-[#F4F7FA] ring-1 ring-[#19C6AD]/45"
                : "text-[#A8B8C8] hover:text-[#F4F7FA]"
            }`}
          >
            {isAm ? "የኢትዮጵያ አውታረ መረብ" : "Ethiopia Network"}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "locations"}
            aria-pressed={view === "locations"}
            onClick={() => switchView("locations")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              view === "locations"
                ? "bg-[#E7B64F]/22 text-[#F7DF9B] ring-1 ring-[#E7B64F]/50"
                : "text-[#A8B8C8] hover:text-[#F4F7FA]"
            }`}
          >
            {isAm ? "የኩባንያ መገኛዎች" : "Company Locations"}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[0.65rem] font-bold tabular-nums ${
                hasVerifiedLocations
                  ? "bg-[#E7B64F] text-[#071421]"
                  : "bg-white/10 text-[#A8B8C8]"
              }`}
            >
              {locationEvidence.length}
            </span>
          </button>
        </div>

        <span className="text-[0.7rem] font-medium text-[#A8B8C8]">
          {view === "network"
            ? isAm
              ? "የሽፋን ጽንሰ-ሐሳብ (ምሳሌያዊ)"
              : "Geographic Coverage Concept"
            : isAm
              ? "በማስረጃ የተረጋገጡ ቦታዎች ብቻ"
              : "Verified sourced locations only"}
        </span>
      </div>

      {/* Main map canvas with softer, warm atmospheric slate-navy palette */}
      <div className="relative aspect-[640/500] w-full overflow-hidden rounded-[24px] border border-[#24394D]/90 bg-gradient-to-br from-[#0F2439] via-[#0B1C2E] to-[#102B3F] shadow-2xl shadow-black/30">
        <svg
          viewBox="0 0 640 500"
          className="h-full w-full transition-opacity duration-300"
          fill="none"
          role="img"
          aria-label={
            view === "network"
              ? "Ethiopia nationwide geographic city network"
              : "Verified Ethiopian company locations map"
          }
        >
          <defs>
            {/* Soft diffused lighting — refined and eye-friendly, not neon */}
            <radialGradient id="eth-soft-teal" cx="44%" cy="50%" r="48%">
              <stop offset="0%" stopColor="#19C6AD" stopOpacity="0.16" />
              <stop offset="55%" stopColor="#1A4259" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0B1C2E" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="eth-soft-gold" cx="56%" cy="44%" r="34%">
              <stop offset="0%" stopColor="#E7B64F" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0B1C2E" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="eth-land-fill" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#183A54" stopOpacity="0.88" />
              <stop offset="52%" stopColor="#122C44" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#10253A" stopOpacity="0.94" />
            </linearGradient>
            <linearGradient id="eth-border-soft" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#56D6C2" stopOpacity="0.78" />
              <stop offset="50%" stopColor="#19C6AD" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#E7B64F" stopOpacity="0.65" />
            </linearGradient>
            <pattern id="eth-grid-fine" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#9FC4DC" strokeOpacity="0.065" strokeWidth="0.75" />
            </pattern>
            <pattern id="eth-texture-dots" width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="0.85" fill="#A8C8DC" fillOpacity="0.13" />
            </pattern>
            <filter id="eth-soft-shadow" x="-12%" y="-12%" width="124%" height="124%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="dot-soft-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="2.1" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id="eth-land-clip">
              <path d={ETHIOPIA_PATH} />
            </clipPath>
          </defs>

          {/* Background subtle grid & soft atmospheric pools */}
          <rect width="640" height="500" fill="url(#eth-grid-fine)" />
          <rect width="640" height="500" fill="url(#eth-soft-teal)" />
          <rect width="640" height="500" fill="url(#eth-soft-gold)" />

          {/* Restrained geographic latitude/longitude hairlines */}
          <g stroke="#B8D2E6" strokeOpacity="0.08" strokeDasharray="3 8" strokeWidth="0.8">
            <line x1="24" y1="125" x2="616" y2="125" />
            <line x1="24" y1="250" x2="616" y2="250" />
            <line x1="24" y1="375" x2="616" y2="375" />
            <line x1="160" y1="24" x2="160" y2="476" />
            <line x1="320" y1="24" x2="320" y2="476" />
            <line x1="480" y1="24" x2="480" y2="476" />
          </g>

          {/* Soft diffused aura behind border */}
          <path
            d={ETHIOPIA_PATH}
            stroke="#56D6C2"
            strokeOpacity="0.16"
            strokeWidth="8"
            strokeLinejoin="round"
            filter="url(#eth-soft-shadow)"
          />

          {/* Main velvety silhouette of Ethiopia */}
          <path
            d={ETHIOPIA_PATH}
            fill="url(#eth-land-fill)"
            stroke="url(#eth-border-soft)"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />

          {/* Fine cartographic texture + elevation contours clipped inside Ethiopia */}
          <g clipPath="url(#eth-land-clip)">
            <rect width="640" height="500" fill="url(#eth-texture-dots)" />
            <ellipse
              cx="268"
              cy="228"
              rx="132"
              ry="114"
              stroke="#B8D2E6"
              strokeOpacity="0.08"
              strokeWidth="1"
            />
            <ellipse
              cx="268"
              cy="228"
              rx="88"
              ry="76"
              stroke="#E7B64F"
              strokeOpacity="0.11"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
          </g>

          {/* Subtle watermark */}
          <text
            x="456"
            y="328"
            fill="#DCE7F2"
            fillOpacity="0.14"
            fontSize="11.5"
            fontWeight="700"
            letterSpacing="0.28em"
            textAnchor="middle"
            className="hidden sm:block"
          >
            ETHIOPIA
          </text>

          {/* ---------- VIEW 1: Illustrative city-to-city corridors ---------- */}
          <g
            strokeLinecap="round"
            style={{
              opacity: view === "network" ? 1 : 0.16,
              transition: "opacity 320ms ease",
            }}
          >
            {NETWORK_CORRIDORS.map((corridor, idx) => {
              const from = cityById.get(corridor.from);
              const to = cityById.get(corridor.to);
              if (!from || !to) return null;
              const d = corridorPath(from, to, corridor.bend);
              const active =
                view === "network" &&
                activeCityId !== null &&
                (corridor.from === activeCityId || corridor.to === activeCityId);
              const dimmed = view === "network" && activeCityId !== null && !active;
              const stroke = corridor.color === "gold" ? "#E7B64F" : "#56D6C2";

              return (
                <g
                  key={corridor.id}
                  className={corridor.showOnMobile ? "" : "hidden sm:inline"}
                  style={{ transition: "opacity 220ms ease" }}
                  opacity={dimmed ? 0.18 : active ? 0.98 : 0.65}
                >
                  {/* Clearly dashed to visually distinguish illustrative coverage */}
                  <path
                    d={d}
                    stroke={stroke}
                    strokeWidth={active ? 2.1 : 1.2}
                    strokeOpacity={active ? 0.9 : 0.45}
                    strokeDasharray={view === "network" ? "5 6" : "2 7"}
                  />
                  {view === "network" && (
                    <path
                      d={d}
                      stroke={corridor.color === "gold" ? "#F7DF9B" : "#9EF5EA"}
                      strokeWidth={active ? 1.6 : 1.0}
                      strokeDasharray="3 13"
                      className="corridor-flow"
                      style={{ animationDuration: `${7 + (idx % 4) * 1.5}s` }}
                    />
                  )}
                  {view === "network" && corridor.pulseSec && (
                    <circle
                      r={active ? 3 : 2.1}
                      fill={corridor.color === "gold" ? "#E7B64F" : "#56D6C2"}
                      fillOpacity={0.92}
                      filter="url(#dot-soft-glow)"
                      className="corridor-particle"
                    >
                      <animateMotion
                        dur={`${corridor.pulseSec}s`}
                        repeatCount="indefinite"
                        begin={`${(idx * 0.6).toFixed(2)}s`}
                        path={d}
                      />
                    </circle>
                  )}
                </g>
              );
            })}
          </g>

          {/* ---------- VIEW 2: Verified multi-branch company arcs ---------- */}
          {view === "locations" && multiBranchArcs.length > 0 && (
            <g strokeLinecap="round">
              {multiBranchArcs.map((arc) => (
                <path
                  key={arc.id}
                  d={arc.d}
                  stroke="#E7B64F"
                  strokeWidth={selectedEvidence?.company.slug === arc.slug ? 2.5 : 1.6}
                  strokeOpacity={0.85}
                />
              ))}
            </g>
          )}

          {/* ---------- City nodes (both views) ---------- */}
          {ETHIOPIA_CITIES.map((city) => {
            const list = evidenceByCity.get(city.id) ?? [];
            const linkedCount = list.length;
            const isSelected = activeCityId === city.id;
            const isHub = city.tier === "hub";
            const coreR = isHub ? 5.6 : city.tier === "major" ? 4.3 : 3.4;
            const haloR = isHub ? 15 : city.tier === "major" ? 11 : 8.5;
            const nodeColor =
              view === "locations"
                ? linkedCount > 0
                  ? "#E7B64F"
                  : "#6B8298"
                : isHub
                  ? "#E7B64F"
                  : city.tier === "major"
                    ? "#19C6AD"
                    : "#56D6C2";

            return (
              <g
                key={city.id}
                transform={`translate(${city.x} ${city.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${city.name} (${city.amName}), ${city.region}${linkedCount > 0 ? `, ${linkedCount} verified companies` : ", no sourced locations yet"}`}
                onMouseEnter={() => setActiveCityId(city.id)}
                onMouseLeave={() => setActiveCityId((curr) => (curr === city.id ? null : curr))}
                onFocus={() => setActiveCityId(city.id)}
                onBlur={() => setActiveCityId((curr) => (curr === city.id ? null : curr))}
                onClick={() => {
                  setActiveCityId((curr) => (curr === city.id ? null : city.id));
                  if (view === "locations" && list[0]) {
                    setSelectedEvidence(list[0]);
                  } else {
                    setSelectedEvidence(null);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveCityId((curr) => (curr === city.id ? null : city.id));
                    if (view === "locations" && list[0]) setSelectedEvidence(list[0]);
                  } else if (e.key === "Escape") {
                    setActiveCityId(null);
                    setSelectedEvidence(null);
                  }
                }}
                style={{ cursor: "pointer", outline: "none" }}
              >
                <circle r="18" fill="transparent" />

                <circle
                  r={isSelected ? haloR + 4 : haloR}
                  fill={nodeColor}
                  fillOpacity={isSelected ? 0.22 : linkedCount > 0 ? 0.16 : 0.1}
                  stroke={nodeColor}
                  strokeOpacity={isSelected ? 0.72 : 0.34}
                  strokeWidth={isSelected ? 1.4 : 0.9}
                  className={(view === "network" && isHub) || isSelected || (view === "locations" && linkedCount > 0) ? "node-pulse" : ""}
                />

                {/* Gold diamond badge for verified company locations in Location view */}
                {view === "locations" && linkedCount > 0 ? (
                  <rect
                    x={-6}
                    y={-6}
                    width={12}
                    height={12}
                    rx={2.5}
                    transform="rotate(45)"
                    fill="#E7B64F"
                    stroke="#0B1C2E"
                    strokeWidth="1.5"
                    filter="url(#dot-soft-glow)"
                  />
                ) : (
                  <circle
                    r={isSelected ? coreR + 1.1 : coreR}
                    fill={nodeColor}
                    stroke="#0B1C2E"
                    strokeWidth="1.4"
                    filter={linkedCount > 0 || view === "network" ? "url(#dot-soft-glow)" : undefined}
                  />
                )}

                {linkedCount > 0 && (
                  <g transform="translate(9 -10)">
                    <circle r="7.5" fill="#E7B64F" stroke="#071421" strokeWidth="1.2" />
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize="8.5"
                      fontWeight="800"
                      fill="#071421"
                    >
                      {linkedCount}
                    </text>
                  </g>
                )}

                <text
                  x={city.labelOffset.dx}
                  y={city.labelOffset.dy}
                  textAnchor={city.labelOffset.anchor}
                  fontSize={isHub ? 12.2 : city.tier === "major" ? 11.2 : 10.2}
                  fontWeight={isHub || isSelected || linkedCount > 0 ? 700 : 600}
                  fill={
                    view === "locations" && linkedCount === 0
                      ? "#9BB0C4"
                      : isSelected
                        ? "#FFFFFF"
                        : isHub
                          ? "#F7DF9B"
                          : "#E4EDF5"
                  }
                  className={`graph-label-halo ${city.showOnMobile ? "" : "hidden sm:inline"}`}
                  pointerEvents="none"
                >
                  {isAm ? city.amName : city.name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* ---------- Floating real company cards (Network view only, restrained to 2) ---------- */}
        {view === "network" && floatingCards[0] && (
          <div className="float-gentle pointer-events-none absolute left-3.5 top-3.5 hidden items-center gap-2.5 rounded-xl border border-white/14 bg-[#0B1C2E]/92 px-3 py-2 shadow-lg shadow-black/25 backdrop-blur-sm sm:flex">
            <CompanyLogo name={floatingCards[0].name} slug={floatingCards[0].slug} size="sm" />
            <div className="leading-tight">
              <div className="text-xs font-bold text-[#F4F7FA]">{floatingCards[0].name}</div>
              <div className="text-[0.68rem] text-[#56D6C2]">
                {floatingCards[0].facts.headquarters[0]?.value ?? floatingCards[0].sector}
              </div>
            </div>
          </div>
        )}

        {view === "network" && floatingCards[1] && (
          <div className="float-gentle-delay pointer-events-none absolute right-3.5 top-4 hidden items-center gap-2.5 rounded-xl border border-white/14 bg-[#0B1C2E]/92 px-3 py-2 shadow-lg shadow-black/25 backdrop-blur-sm sm:flex">
            <CompanyLogo name={floatingCards[1].name} slug={floatingCards[1].slug} size="sm" />
            <div className="leading-tight">
              <div className="text-xs font-bold text-[#F4F7FA]">{floatingCards[1].name}</div>
              <div className="text-[0.68rem] text-[#E7B64F]">
                {floatingCards[1].facts.headquarters[0]?.value ?? floatingCards[1].sector}
              </div>
            </div>
          </div>
        )}

        {/* ---------- Ranked cities strip (Locations view when data exists) ---------- */}
        {view === "locations" && rankedCities.length > 0 && (
          <div className="absolute left-3.5 right-3.5 top-3.5 flex flex-wrap gap-1.5">
            {rankedCities.slice(0, 5).map(({ city, count }) => (
              <button
                key={city.id}
                type="button"
                onClick={() => {
                  setActiveCityId(city.id);
                  const first = evidenceByCity.get(city.id)?.[0] ?? null;
                  setSelectedEvidence(first);
                }}
                className={`cursor-pointer rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold backdrop-blur-sm transition ${
                  activeCityId === city.id
                    ? "border-[#E7B64F] bg-[#E7B64F]/25 text-[#F7DF9B]"
                    : "border-white/15 bg-[#071421]/82 text-[#E4EDF5] hover:border-[#E7B64F]/60"
                }`}
              >
                {isAm ? city.amName : city.name} · <span className="text-[#E7B64F]">{count}</span>
              </button>
            ))}
          </div>
        )}

        {/* ---------- Honest empty-state card (Locations view when no sourced locations exist yet) ---------- */}
        {view === "locations" && !hasVerifiedLocations && (
          <div className="pointer-events-auto absolute inset-x-4 bottom-12 mx-auto max-w-sm rounded-2xl border border-[#E7B64F]/35 bg-[#0B1C2E]/94 px-4 py-3.5 text-center shadow-xl shadow-black/40 backdrop-blur-md">
            <p className="text-xs font-bold text-[#F7DF9B]">
              {isAm
                ? "እስካሁን የተረጋገጡ የኩባንያ መገኛዎች የሉም"
                : "No verified company locations yet"}
            </p>
            <p className="mt-1 text-[0.72rem] leading-relaxed text-[#A8B8C8]">
              {isAm
                ? "መረጃ እስኪገነባ ድረስ ምንም ምሳሌያዊ ኩባንያ ከከተማ ጋር አናገናኝም።"
                : "We never place fictional pins. Once profiles are built from public sources, documented HQ and branch locations appear here automatically."}
            </p>
            <Link
              href="/build"
              className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#E7B64F] px-3 py-1 text-[0.7rem] font-bold text-[#071421] transition hover:brightness-105"
            >
              {isAm ? "መረጃ ፍጠር →" : "Build a profile live →"}
            </Link>
          </div>
        )}

        {/* ---------- Interactive city / verified company evidence panel ---------- */}
        {(selectedEvidence || (activeCity && (view === "network" || hasVerifiedLocations))) && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-12 right-3.5 z-20 max-w-[250px] rounded-xl border border-[#E7B64F]/40 bg-[#071421]/95 px-3.5 py-3 text-xs shadow-2xl shadow-black/45 backdrop-blur-md"
          >
            {selectedEvidence ? (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <CompanyLogo
                      name={selectedEvidence.company.name}
                      slug={selectedEvidence.company.slug}
                      size="sm"
                    />
                    <div className="min-w-0 leading-tight">
                      <div className="truncate font-bold text-[#F4F7FA]">
                        {selectedEvidence.company.name}
                      </div>
                      <div className="text-[0.68rem] text-[#E7B64F]">
                        {selectedEvidence.cityName} · {selectedEvidence.field}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close details"
                    onClick={() => setSelectedEvidence(null)}
                    className="cursor-pointer text-[#A8B8C8] hover:text-white"
                  >
                    ✕
                  </button>
                </div>
                <p className="mt-2 text-[0.7rem] leading-snug text-[#DCE7F2]">
                  {selectedEvidence.value}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-[0.68rem]">
                  <a
                    href={selectedEvidence.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#56D6C2] underline underline-offset-2"
                  >
                    {hostOf(selectedEvidence.sourceUrl)} ↗
                  </a>
                  <Link
                    href={`/companies/${selectedEvidence.company.slug}`}
                    className="font-semibold text-[#E7B64F] hover:underline"
                  >
                    {isAm ? "መረጃ →" : "Profile →"}
                  </Link>
                </div>
              </div>
            ) : activeCity ? (
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <strong className="font-bold text-[#F4F7FA]">{activeCity.name}</strong>
                  <span className="text-[0.7rem] text-[#56D6C2]">{activeCity.amName}</span>
                </div>
                <p className="mt-0.5 text-[0.68rem] text-[#A8B8C8]">
                  {isAm ? activeCity.regionAm : activeCity.region}
                </p>
                <p className="mt-2 border-t border-white/10 pt-1.5 text-[0.7rem] leading-snug text-[#DCE7F2]">
                  {activeCityEvidence.length > 0 ? (
                    <>
                      <span className="font-bold text-[#E7B64F]">{activeCityEvidence.length}</span>{" "}
                      {isAm
                        ? "በማስረጃ የተረጋገጠ ኩባንያ"
                        : activeCityEvidence.length === 1
                          ? "verified company documented"
                          : "verified companies documented"}
                    </>
                  ) : (
                    <span className="text-[#A8B8C8]">
                      {isAm
                        ? "ምሳሌያዊ የሽፋን ነጥብ — የተረጋገጠ የኩባንያ መገኛ ገና የለም።"
                        : "Illustrative coverage node — no sourced company locations yet."}
                    </span>
                  )}
                </p>
              </div>
            ) : null}
          </div>
        )}

        {/* ---------- Clear, honest legend footer ---------- */}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-white/10 bg-[#071421]/88 px-3.5 py-2 text-[0.68rem] text-[#A8B8C8] backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#E7B64F]" />
              {isAm ? "ዋና ማዕከል" : "Capital hub"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-2 w-2 rounded-full bg-[#19C6AD]" />
              {isAm ? "ከተሞች" : "Cities"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="inline-block h-2.5 w-2.5 rotate-45 rounded-[1.5px] bg-[#E7B64F]" />
              {isAm ? "የተረጋገጠ ቦታ" : "Verified location"}
            </span>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <span aria-hidden className="inline-block w-4 border-t border-dashed border-[#56D6C2]" />
              {isAm ? "ምሳሌያዊ መስመር" : "Illustrative Network"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
