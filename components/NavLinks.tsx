"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Search" },
  { href: "/compare", label: "Compare" },
  { href: "/graph", label: "Ownership map" },
  { href: "/tracker", label: "Tracker" },
];

export function NavLinks() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/companies") : pathname.startsWith(href);

  return (
    <nav aria-label="Primary" className="flex flex-wrap items-center gap-1 text-sm">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={isActive(l.href) ? "page" : undefined}
          className={
            isActive(l.href)
              ? "rounded-full bg-white/12 px-3.5 py-1.5 font-semibold text-white ring-1 ring-white/25"
              : "rounded-full px-3.5 py-1.5 font-medium text-slate-300 transition hover:bg-white/8 hover:text-white"
          }
        >
          {l.label}
        </Link>
      ))}
      <Link
        href="/build"
        aria-current={pathname.startsWith("/build") ? "page" : undefined}
        className="btn btn-gold ml-1 !px-4 !py-1.5 text-sm"
      >
        <span aria-hidden>＋</span> Build profile
      </Link>
    </nav>
  );
}
