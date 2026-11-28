import Image from "next/image";
import { trust } from "@/content/landing";
import styles from "./Trust.module.css";

/** Safety and follow-through, as plain statements next to a craft photo. No icons. */
export function Trust() {
  return (
    <section className={styles.section} aria-labelledby="trust-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.photo}>
          <Image src={trust.photo.src} alt={trust.photo.alt} width={1400} height={933} sizes="(max-width: 900px) 92vw, 520px" />
        </div>
        <div className={styles.copy}>
          <h2 id="trust-title">{trust.title}</h2>
          <ul className={styles.items}>
            {trust.items.map((t) => (
              <li key={t.lead}>
                <b>{t.lead}</b> {t.body}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
