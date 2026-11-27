import Image from "next/image";
import Link from "next/link";
import styles from "./Logo.module.css";

type LogoProps = {
  href?: string;
  /** Rendered height in px; width follows the artwork's ratio. */
  height?: number;
  eager?: boolean;
  onClick?: () => void;
};

// Intrinsic size of /public/brand/logo-full.png (cut from the brand board).
const LOGO_W = 964;
const LOGO_H = 243;

export function Logo({ href = "/", height = 36, eager = false, onClick }: LogoProps) {
  return (
    <Link href={href} className={styles.logo} aria-label="Sokongin, ke beranda" onClick={onClick}>
      <Image
        src="/brand/logo-full.png"
        alt=""
        width={LOGO_W}
        height={LOGO_H}
        style={{ height, width: Math.round((height * LOGO_W) / LOGO_H) }}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
      />
    </Link>
  );
}
