import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

import { userRole } from "@/db/schema/enums";

export const ROLES = userRole.enumValues;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super admin",
  editor: "Éditeur",
  viewer: "Lecteur",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && ROLES.includes(value as Role);
}

// Who may change the app's content (docs/PROJET.md, §2). Server Actions check
// them with requireRole(...EDITOR_ROLES); pages use canEdit() to hide buttons.

/** Roles allowed to add and edit content (photos, people, places…). */
export const EDITOR_ROLES = ["super_admin", "editor"] as const satisfies Role[];

/** Roles allowed to delete content. */
export const DELETER_ROLES = ["super_admin"] as const satisfies Role[];

export function canEdit(role: Role): boolean {
  return (EDITOR_ROLES as readonly Role[]).includes(role);
}

export function canDelete(role: Role): boolean {
  return (DELETER_ROLES as readonly Role[]).includes(role);
}

// Permissions on Better Auth's own admin features (accounts and sessions):
// only the super admin manages accounts. Permissions on the app's content
// (photos, people…) are checked with requireRole() in src/lib/guards.ts.
export const accessControl = createAccessControl(defaultStatements);

export const authRoles = {
  super_admin: accessControl.newRole(adminAc.statements),
  editor: accessControl.newRole({ user: [], session: [] }),
  viewer: accessControl.newRole({ user: [], session: [] }),
} satisfies Record<Role, unknown>;
