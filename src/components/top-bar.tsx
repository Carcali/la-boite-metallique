import { Search } from "lucide-react";
import { Suspense, useId } from "react";

import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

import styles from "./top-bar.module.scss";

// Top bar of the signed-in pages: global search on the left, theme switch and
// account menu on the right.
export function TopBar() {
  const hintId = useId();

  return (
    <header className={styles.bar}>
      {/* The global search is not built yet: the field is shown, disabled. */}
      <div role="search" className={styles.search}>
        <label className={styles.field}>
          <span className={styles.visuallyHidden}>Rechercher</span>
          <Search aria-hidden size={16} className={styles.searchIcon} />
          <input
            type="search"
            disabled
            placeholder="Rechercher une photo, une personne, un lieu…"
            aria-describedby={hintId}
            className={styles.input}
          />
        </label>
        <span id={hintId} className={styles.visuallyHidden}>
          La recherche n’est pas encore disponible.
        </span>
      </div>
      <div className={styles.end}>
        <ThemeToggle />
        {/* The menu reads the session, so it streams in after the shell. */}
        <Suspense fallback={null}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
