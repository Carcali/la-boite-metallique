"use client";

import {
  Activity,
  Book,
  Download,
  Image,
  LayoutGrid,
  ListChecks,
  MapPin,
  Menu,
  Network,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { Collapsible } from "radix-ui";

import { isInSection } from "@/lib/navigation";

import styles from "./sidebar-nav.module.scss";

type NavItem = {
  id: string;
  label: string;
  /** null: the module is not built yet, and the entry stays hidden. */
  href: string | null;
  icon: LucideIcon;
  /** Paths where the entry is shown as the current one. */
  sections: readonly string[];
  /** Shown to editors only (a task, not a page to read). */
  editorsOnly?: boolean;
  /** Shows the number of photos to complete. */
  hasQueueCount?: boolean;
};

type NavGroup = {
  title: string;
  adminOnly?: boolean;
  items: readonly NavItem[];
};

const GROUPS: readonly NavGroup[] = [
  {
    title: "Archives",
    items: [
      {
        id: "dashboard",
        label: "Tableau de bord",
        href: "/dashboard",
        icon: LayoutGrid,
        sections: ["/dashboard"],
      },
      {
        id: "gallery",
        label: "Galerie",
        href: "/gallery",
        icon: Image,
        sections: ["/gallery", "/photos"],
      },
      {
        // Until the review queue (/photos/review) exists: the gallery's
        // incomplete photos. Never "current", the gallery entry already is.
        id: "queue",
        label: "File à compléter",
        href: "/gallery?incomplete=true",
        icon: ListChecks,
        sections: [],
        editorsOnly: true,
        hasQueueCount: true,
      },
      {
        id: "people",
        label: "Personnes",
        href: "/people",
        icon: User,
        sections: ["/people"],
      },
      {
        id: "places",
        label: "Lieux",
        href: "/places",
        icon: MapPin,
        sections: ["/places"],
      },
      {
        id: "tree",
        label: "Arbre",
        href: "/tree",
        icon: Network,
        sections: ["/tree"],
      },
    ],
  },
  {
    title: "Le livre",
    items: [
      {
        id: "chapters",
        label: "Chapitres",
        href: "/chapters",
        icon: Book,
        sections: ["/chapters"],
      },
      {
        id: "exports",
        label: "Exports InDesign",
        href: null,
        icon: Download,
        sections: [],
      },
    ],
  },
  {
    title: "Administration",
    adminOnly: true,
    items: [
      {
        id: "users",
        label: "Comptes",
        href: null,
        icon: Users,
        sections: ["/admin/users"],
      },
      {
        id: "activity",
        label: "Journal d'activité",
        href: null,
        icon: Activity,
        sections: ["/admin/activity"],
      },
    ],
  },
];

const countFormat = new Intl.NumberFormat("fr-FR");

type SidebarNavProps = {
  isAdmin: boolean;
  canEdit: boolean;
  /** Photos to complete; null while unknown. */
  queueCount: number | null;
};

// Sidebar: logo and the main navigation, grouped. A client component to
// highlight the current page and to fold the menu on small screens. The
// current path is only known at request time: render it inside <Suspense>
// with <SidebarNavFallback /> (see components/app-sidebar.tsx).
export function SidebarNav(props: SidebarNavProps) {
  return <SidebarFrame {...props} pathname={usePathname()} />;
}

/** Same sidebar, nothing highlighted, until the session and path are known. */
export function SidebarNavFallback() {
  return <SidebarFrame isAdmin={false} canEdit={false} queueCount={null} />;
}

function SidebarFrame({
  isAdmin,
  canEdit,
  queueCount,
  pathname,
}: SidebarNavProps & { pathname?: string }) {
  const navId = useId();
  // On small screens the menu is folded. It is open for the page where it was
  // opened only: following a link folds it again, without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const isOpen = pathname !== undefined && openOn === pathname;

  const groups = GROUPS.filter((group) => isAdmin || !group.adminOnly)
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => item.href !== null && (canEdit || !item.editorsOnly),
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <Collapsible.Root
      open={isOpen}
      onOpenChange={(open) => setOpenOn(open ? (pathname ?? null) : null)}
      className={styles.sidebar}
    >
      <div className={styles.top}>
        <Link href="/dashboard" className={styles.brand}>
          <LogoMark />
          <span className={styles.brandName}>La boite métallique</span>
        </Link>
        <Collapsible.Trigger className={styles.menuButton}>
          {isOpen ? (
            <X aria-hidden size={18} />
          ) : (
            <Menu aria-hidden size={18} />
          )}
          Menu
        </Collapsible.Trigger>
      </div>

      {/* Always mounted: on wide screens the CSS shows it whatever its state. */}
      <Collapsible.Content forceMount className={styles.content}>
        <nav aria-label="Navigation principale" className={styles.nav}>
          {groups.map((group) => {
            const titleId = `${navId}-${group.title}`;
            return (
              <div
                key={group.title}
                role="group"
                aria-labelledby={titleId}
                className={styles.group}
              >
                <p id={titleId} className={styles.groupTitle}>
                  {group.title}
                </p>
                <ul className={styles.list}>
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <NavLink
                        item={item}
                        isCurrent={
                          pathname !== undefined &&
                          isInSection(pathname, item.sections)
                        }
                        count={item.hasQueueCount ? queueCount : null}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

function NavLink({
  item,
  isCurrent,
  count,
}: {
  item: NavItem;
  isCurrent: boolean;
  count: number | null;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href ?? ""}
      className={styles.link}
      aria-current={isCurrent ? "page" : undefined}
    >
      <Icon aria-hidden size={18} strokeWidth={1.6} className={styles.icon} />
      <span className={styles.label}>{item.label}</span>
      {count !== null && count > 0 && (
        <span className={styles.badge}>
          {countFormat.format(count)}
          <span className={styles.visuallyHidden}>
            {count > 1 ? " photos" : " photo"}
          </span>
        </span>
      )}
    </Link>
  );
}

// The metal box of the logo (from the mockups).
function LogoMark() {
  return (
    <svg
      width="26"
      height="22"
      viewBox="0 0 26 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
      className={styles.logoMark}
    >
      <path d="M1 7h24v14H1z" />
      <path d="M0.5 7h25V2.5H0.5z" />
      <path d="M10 12h6" />
    </svg>
  );
}
