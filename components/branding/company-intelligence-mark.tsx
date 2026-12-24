import React from "react";

/**
 * Geometric brand mark for Ethiopian Company Intelligence.
 * Interconnected nodes form a subtle diamond/hex corporate lattice
 * (echoing traditional woven Ethiopian geometric motifs) inside a deep-navy
 * or vibrant-teal badge. Recognizable down to 16px favicon size.
 */
export function CompanyIntelligenceMark({
  size = 40,
  className = "",
  variant = "teal",
}: {
  size?: number;
  className?: string;
  variant?: "teal" | "dark" | "mono";
}) {
  const bg =
    variant === "dark"
      ? "#0B1C2E"
      : variant === "mono"
        ? "currentColor"
        : "#19C6AD";
  const stroke =
    variant === "dark"
      ? "#56D6C2"
      : variant === "mono"
        ? "#FFFFFF"
        : "#071421";
  const nodePrimary =
    variant === "dark"
      ? "#F4F7FA"
      : variant === "mono"
        ? "#FFFFFF"
        : "#F4F7FA";
  const nodeAccent = variant === "mono" ? "#FFFFFF" : "#E7B64F";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      role="img"
      aria-label="Ethiopian Company Intelligence"
    >
      <rect width="48" height="48" rx="13" fill={bg} />
      {variant === "dark" && (
        <rect
          x="1"
          y="1"
          width="46"
          height="46"
          rx="12"
          stroke="#24394D"
          strokeWidth="1.5"
        />
      )}
      <g
        stroke={stroke}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M24 10L37 18.5V30.5L24 38L11 30.5V18.5L24 10Z" />
        <path d="M11 18.5L24 24.5L37 18.5" />
        <path d="M24 24.5V38" />
        <path d="M24 10V17" strokeOpacity="0.45" />
      </g>
      <circle cx="24" cy="10" r="3.4" fill={nodeAccent} />
      <circle cx="11" cy="18.5" r="3.4" fill={nodePrimary} />
      <circle cx="37" cy="18.5" r="3.4" fill={nodePrimary} />
      <circle cx="11" cy="30.5" r="2.9" fill={nodePrimary} />
      <circle cx="37" cy="30.5" r="2.9" fill={nodePrimary} />
      <circle cx="24" cy="38" r="3.4" fill={nodePrimary} />
      <circle
        cx="24"
        cy="24.5"
        r="4.1"
        fill={nodePrimary}
        stroke={stroke}
        strokeWidth="1.8"
      />
    </svg>
  );
}
