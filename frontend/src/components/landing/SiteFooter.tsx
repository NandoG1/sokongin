import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { footer } from "@/content/landing";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.row}`}>
        <div className={styles.brand}>
          <Logo height={30} />
          <p>{footer.copyright}</p>
        </div>
        <nav aria-label="Tautan footer">
          <ul className={styles.links}>
            {footer.links.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
