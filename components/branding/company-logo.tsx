"use client";

import { useState } from "react";
import { getCompanyLogo } from "@/lib/logos";

export interface CompanyLogoProps {
  name: string;
  slug?: string;
  logoUrl?: string | null;
  initials?: string;
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CompanyLogoProps["size"]>, { box: string; text: string; pad: string }> = {
  sm: { box: "h-9 w-9 rounded-lg", text: "text-xs", pad: "p-1" },
  md: { box: "h-12 w-12 rounded-xl", text: "text-sm", pad: "p-1.5" },
  lg: { box: "h-16 w-16 rounded-2xl", text: "text-lg", pad: "p-2" },
};

function deriveInitials(name: string): string {
  const words = name
    .replace(/[^A-Za-z0-9\u1200-\u137F\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "•";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function CompanyLogo({
  name,
  slug,
  logoUrl,
  initials,
  size = "md",
  variant = "light",
  className = "",
}: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);
  const meta = slug ? getCompanyLogo(slug) : null;
  const resolvedSrc = logoUrl ?? meta?.src ?? null;
  const sz = SIZE_CLASSES[size];

  // Official corporate logos often use dark ink on transparent backgrounds,
  // so default to a crisp neutral light tile unless the logo itself is light-on-dark.
  const tileSurface = meta?.surface ?? (variant === "dark" ? "dark" : "light");
  const containerBg =
    tileSurface === "dark"
      ? "bg-[#0B1C2E] ring-1 ring-white/15"
      : "bg-white ring-1 ring-[#E2DFD6] dark:bg-[#F4F7FA] dark:ring-white/20";

  if (!resolvedSrc || failed) {
    return (
      <span
        aria-label={`${name} monogram`}
        className={`grid shrink-0 place-items-center bg-gradient-to-br from-[#0B1C2E] to-[#0D9488] font-extrabold tracking-wide text-white shadow-sm ring-1 ring-white/15 ${sz.box} ${sz.text} ${className}`}
      >
        {initials ?? deriveInitials(name)}
      </span>
    );
  }

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden shadow-sm ${containerBg} ${sz.box} ${sz.pad} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt={`${name} logo`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </span>
  );
}
