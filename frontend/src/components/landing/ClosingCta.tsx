import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Sparkle } from "@/components/ui/Sparkle";
import { closing } from "@/content/landing";
import styles from "./ClosingCta.module.css";

export function ClosingCta() {
  return (
    <section className={styles.band} aria-labelledby="closing-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <h2 id="closing-title">{closing.title}</h2>
          <div className={styles.ctas}>
            {closing.ctas.map((c) => (
              <ButtonLink key={c.label} href={c.href} variant={c.variant} size="lg" arrow>
                {c.label}
              </ButtonLink>
            ))}
          </div>
        </div>

        <div className={styles.art} aria-hidden="true">
          {/* sparkle lattice from the brand board's design elements */}
          <svg className={styles.lattice} viewBox="0 0 320 240" focusable="false">
            <defs>
              <pattern id="sparkle-lattice" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M20 4c.9 7.4 4.6 11.1 12 12-7.4.9-11.1 4.6-12 12-.9-7.4-4.6-11.1-12-12 7.4-.9 11.1-4.6 12-12Z" />
              </pattern>
            </defs>
            <rect width="320" height="240" fill="url(#sparkle-lattice)" />
          </svg>
          <span className={styles.mark}>
            <Image src="/brand/logo-mark.png" alt="" width={258} height={243} />
          </span>
          <Sparkle size={34} className={styles.sparkA} />
          <Sparkle size={18} className={styles.sparkB} color="var(--terracotta-400)" />
        </div>
      </div>
    </section>
  );
}
