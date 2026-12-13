import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/guards";
import { ROLE_LABELS } from "@/lib/roles";
import { logout } from "@/lib/session/actions";

import styles from "./user-menu.module.scss";

// Reads the session: render it inside <Suspense> (see app/(app)/layout.tsx).
export async function UserMenu() {
  const user = await requireUser();

  return (
    <div className={styles.menu}>
      <p className={styles.identity}>
        <span className={styles.name}>{user.name}</span>
        <span className={styles.role}>{ROLE_LABELS[user.role]}</span>
      </p>
      <form action={logout}>
        <Button type="submit" variant="secondary">
          Se déconnecter
        </Button>
      </form>
    </div>
  );
}
