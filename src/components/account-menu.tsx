"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useTransition } from "react";

import { logout } from "@/lib/session/actions";
import { getInitials } from "@/lib/users/format";

import styles from "./account-menu.module.scss";

type AccountMenuProps = {
  name: string;
  email: string;
  roleLabel: string;
};

// Account menu of the top bar: avatar, name and role; its entry signs out.
// Radix handles the keyboard (Enter, arrows, Escape) and the focus.
export function AccountMenu({ name, email, roleLabel }: AccountMenuProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={styles.trigger}>
        <span aria-hidden className={styles.avatar}>
          {getInitials(name)}
        </span>
        {/* Hidden on small screens, still the button's accessible name. */}
        <span className={styles.identity}>
          <span className={styles.name}>{name}</span>
          <span className={styles.role}>{roleLabel}</span>
        </span>
        <ChevronDown aria-hidden size={14} className={styles.chevron} />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className={styles.content}
        >
          <DropdownMenu.Label className={styles.email}>
            {email}
          </DropdownMenu.Label>
          <DropdownMenu.Separator className={styles.separator} />
          <DropdownMenu.Item
            className={styles.item}
            disabled={isPending}
            onSelect={() => startTransition(() => logout())}
          >
            <LogOut aria-hidden size={16} />
            Se déconnecter
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
