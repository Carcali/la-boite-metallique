import { requireUser } from "@/lib/guards";
import { ROLE_LABELS } from "@/lib/roles";

import { AccountMenu } from "./account-menu";

// Reads the session: render it inside <Suspense> (see components/top-bar.tsx).
export async function UserMenu() {
  const user = await requireUser();

  return (
    <AccountMenu
      name={user.name}
      email={user.email}
      roleLabel={ROLE_LABELS[user.role]}
    />
  );
}
