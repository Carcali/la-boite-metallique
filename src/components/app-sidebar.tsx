import { requireUser } from "@/lib/guards";
import { countIncompletePhotos } from "@/lib/photos/queries";
import { canEdit } from "@/lib/roles";

import { SidebarNav, SidebarNavFallback } from "./sidebar-nav";

// Sidebar of the signed-in pages. It reads the session (the Administration
// group is for the super admin only) and the photos to complete: render it
// inside <Suspense> with <AppSidebarFallback /> (see app/(app)/layout.tsx).
// Hiding a link protects nothing: each page checks the role itself.
export async function AppSidebar() {
  const user = await requireUser();
  const isEditor = canEdit(user.role);
  const queueCount = isEditor ? await countIncompletePhotos() : null;

  return (
    <SidebarNav
      isAdmin={user.role === "super_admin"}
      canEdit={isEditor}
      queueCount={queueCount}
    />
  );
}

export { SidebarNavFallback as AppSidebarFallback };
