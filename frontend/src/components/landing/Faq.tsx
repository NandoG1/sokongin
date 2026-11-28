import Link from "next/link";
import { faq } from "@/content/landing";
import styles from "./Faq.module.css";

export function Faq() {
  return (
    <section id={faq.id} className={styles.section} aria-labelledby="faq-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.side}>
          <h2 id="faq-title">{faq.title}</h2>
          <p>
            <Link href="/kontak">{faq.more}</Link>
          </p>
        </div>

        <div className={styles.list}>
          {faq.items.map((item, i) => (
            <details key={item.q} className={styles.item} open={i === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
