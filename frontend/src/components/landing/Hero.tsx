import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { hero } from "@/content/landing";
import { Display } from "./Display";
import { hand } from "./fonts";
import styles from "./Hero.module.css";

/** Opens with a real market stall and the owner's own words. The highlighter marks the
 * phrases Sokongin turned into needs (N1–N4); it sweeps in once on load. */
export function Hero() {
  let marked = 0;

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <h1 id="hero-title" className={styles.title}>
            <Display text={hero.title} />
          </h1>
          <p className={styles.sub}>{hero.sub}</p>
          <div className={styles.actions}>
            <ButtonLink href={hero.primary.href} size="lg">
              {hero.primary.label}
            </ButtonLink>
            <Link href={hero.secondary.href} className={styles.secondary}>
              {hero.secondary.label}
            </Link>
          </div>
          <p className={styles.fine}>{hero.fineprint}</p>
        </div>

        <figure className={styles.figure}>
          <div className={styles.photo}>
            <Image src={hero.photo.src} alt={hero.photo.alt} width={960} height={1200} sizes="(max-width: 900px) 92vw, 520px" priority />
          </div>
          <div className={styles.noteWrap}>
            <blockquote className={`${styles.note} ${hand.className}`}>
              <p>
                {hero.note.map((part, i) =>
                  "need" in part && part.need ? (
                    <mark key={i} className={styles.mark} style={{ "--i": marked++ } as CSSProperties}>
                      {part.text}
                      <sup className={styles.code} aria-label={`kebutuhan ${part.need}`}>
                        {part.need}
                      </sup>
                    </mark>
                  ) : (
                    <span key={i}>{part.text}</span>
                  ),
                )}
              </p>
            </blockquote>
            <figcaption className={styles.caption}>{hero.noteCaption}</figcaption>
          </div>
        </figure>
      </div>
    </section>
  );
}
