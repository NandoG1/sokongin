import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sparkle } from "@/components/ui/Sparkle";
import { hero } from "@/content/landing";
import { MatchPreview } from "./MatchPreview";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <p className={styles.badge}>
            <Sparkle size={16} />
            {hero.badge}
          </p>
          <h1 id="hero-title" className={styles.title}>
            {hero.title}
          </h1>
          <p className={styles.sub}>{hero.sub}</p>

          <div className={styles.ctas}>
            {hero.ctas.map((c) => (
              <ButtonLink key={c.label} href={c.href} variant={c.variant} size="lg" arrow>
                {c.label}
              </ButtonLink>
            ))}
          </div>

          <ul className={styles.trust}>
            {hero.trust.map((t) => (
              <li key={t.label}>
                <span className={styles.trustIcon}>
                  <Icon name={t.icon} size={18} />
                </span>
                {t.label}
              </li>
            ))}
          </ul>
        </div>

        <MatchPreview />
      </div>
    </section>
  );
}
