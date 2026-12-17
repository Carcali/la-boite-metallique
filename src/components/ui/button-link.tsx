import Link from "next/link";
import type { ComponentProps } from "react";

import type { ButtonSize } from "./button";
import styles from "./button.module.scss";

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: "primary" | "secondary" | "ghost";
  size?: ButtonSize;
};

// A link that looks like a button: navigation stays a link (<a>), for
// accessibility and to open it in a new tab.
export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={[styles.button, styles[variant], styles[size], className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
