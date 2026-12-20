"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "./app-nav.module.scss";

const LINKS = [
  { href: "/dashboard", label: "Tableau de bord" },
  { href: "/gallery", label: "Galerie" },
  { href: "/people", label: "Personnes" },
  { href: "/tree", label: "Arbre" },
  { href: "/places", label: "Lieux" },
  { href: "/chapters", label: "Chapitres" },
] as const;

// Main navigation. A client component only to highlight the current section.
// The current path is only known at request time: render it inside <Suspense>
// with <AppNavFallback /> (see app/(app)/layout.tsx).
export function AppNav() {
  return <NavLinks pathname={usePathname()} />;
}

/** Same links, none highlighted, shown until the current path is known. */
export function AppNavFallback() {
  return <NavLinks />;
}

function NavLinks({ pathname }: { pathname?: string }) {
  return (
    <nav aria-label="Navigation principale" className={styles.nav}>
      {LINKS.map(({ href, label }) => {
        const isCurrent =
          pathname !== undefined &&
          (pathname === href || pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            className={styles.link}
            aria-current={isCurrent ? "page" : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
