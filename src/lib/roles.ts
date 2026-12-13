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

// Permissions on Better Auth's own admin features (accounts and sessions):
// only the super admin manages accounts. Permissions on the app's content
// (photos, people…) are checked with requireRole() in src/lib/guards.ts.
export const accessControl = createAccessControl(defaultStatements);

export const authRoles = {
  super_admin: accessControl.newRole(adminAc.statements),
  editor: accessControl.newRole({ user: [], session: [] }),
  viewer: accessControl.newRole({ user: [], session: [] }),
} satisfies Record<Role, unknown>;
