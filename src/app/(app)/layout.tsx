import { Suspense } from "react";

import { AppSidebar, AppSidebarFallback } from "@/components/app-sidebar";
import { TopBar } from "@/components/top-bar";

import styles from "./app-layout.module.scss";

// Shell of the signed-in pages: sidebar, top bar, content. It only displays:
// a layout is not re-run when navigating between pages, so each page checks
// the session itself with requireUser() (CLAUDE.md, rule 2).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.shell}>
      {/* The sidebar reads the session, so it streams in after the shell. */}
      <Suspense fallback={<AppSidebarFallback />}>
        <AppSidebar />
      </Suspense>
      <div className={styles.column}>
        <TopBar />
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
