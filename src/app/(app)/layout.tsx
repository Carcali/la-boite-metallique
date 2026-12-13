import Link from "next/link";
import { Suspense } from "react";

import { AppNav, AppNavFallback } from "@/components/app-nav";
import { UserMenu } from "@/components/user-menu";

import styles from "./app-layout.module.scss";

// Shell of the signed-in pages. It only displays: a layout is not re-run when
// navigating between pages, so each page checks the session itself with
// requireUser() (CLAUDE.md, rule 2).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className={styles.header}>
        <div className={styles.start}>
          <Link href="/dashboard" className={styles.brand}>
            La boite métallique
          </Link>
          <Suspense fallback={<AppNavFallback />}>
            <AppNav />
          </Suspense>
        </div>
        {/* The menu reads the session, so it streams in after the shell. */}
        <Suspense fallback={null}>
          <UserMenu />
        </Suspense>
      </header>
      <main className={styles.main}>{children}</main>
    </>
  );
}
