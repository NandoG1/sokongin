import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "outline" | "ghost" | "light" | "danger" | "dangerSolid" | "soft";
type Size = "sm" | "md" | "lg";

function classes(variant: ButtonVariant, size: Size, block: boolean, className?: string) {
  return [styles.btn, styles[variant], styles[size], block ? styles.block : "", className ?? ""].filter(Boolean).join(" ");
}

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: Size;
  arrow?: boolean;
  icon?: IconName;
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
  icon,
  block = false,
  className,
  onClick,
}: ButtonLinkProps) {
  return (
    <Link href={href} className={classes(variant, size, block, className)} onClick={onClick}>
      {icon ? <Icon name={icon} size={18} /> : null}
      <span>{children}</span>
      {arrow ? <Icon name="arrowRight" size={18} className={styles.arrow} /> : null}
    </Link>
  );
}

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: Size;
  arrow?: boolean;
  icon?: IconName;
  block?: boolean;
  /** Shows a spinner and blocks clicks while a request is running. */
  loading?: boolean;
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  arrow = false,
  icon,
  block = false,
  loading = false,
  className,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classes(variant, size, block, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      {children ? <span>{children}</span> : null}
      {arrow && !loading ? <Icon name="arrowRight" size={18} className={styles.arrow} /> : null}
    </button>
  );
}
