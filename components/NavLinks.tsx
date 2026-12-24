"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "./LanguageProvider";
import type { StringKey } from "@/lib/i18n";

const LINKS: { href: string; labelKey: StringKey }[] = [
  { href: "/", labelKey: "navSearch" },
  { href: "/compare", labelKey: "navCompare" },
  { href: "/graph", labelKey: "navGraph" },
  { href: "/tracker", labelKey: "navTracker" },
];

export function NavLinks() {
  const pathname = usePathname();
  const { tr } = useLang();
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
          {tr(l.labelKey)}
        </Link>
      ))}
      <Link
        href="/build"
        aria-current={pathname.startsWith("/build") ? "page" : undefined}
        className="btn btn-gold ml-1 !px-4 !py-1.5 text-sm"
      >
        <span aria-hidden>＋</span> {tr("navBuild")}
      </Link>
    </nav>
  );
}
