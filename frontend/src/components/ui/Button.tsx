import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "outline" | "ghost" | "light";

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: "md" | "lg";
  arrow?: boolean;
  block?: boolean;
  className?: string;
  onClick?: () => void;
};

/** Pill button from the brand board ("Get Started →" / "Learn More →"), rendered as a link. */
export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "md",
  arrow = false,
  block = false,
  className,
  onClick,
}: ButtonLinkProps) {
  const cls = [styles.btn, styles[variant], styles[size], block ? styles.block : "", className ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
    <Link href={href} className={cls} onClick={onClick}>
      <span>{children}</span>
      {arrow ? <Icon name="arrowRight" size={18} className={styles.arrow} /> : null}
    </Link>
  );
}
