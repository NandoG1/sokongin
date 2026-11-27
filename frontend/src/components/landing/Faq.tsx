import { Icon } from "@/components/ui/Icon";
import { Sparkle } from "@/components/ui/Sparkle";
import { faq } from "@/content/landing";
import styles from "./Faq.module.css";

export function Faq() {
  return (
    <section id={faq.id} className={styles.section} aria-labelledby="faq-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.side}>
          <Sparkle size={28} />
          <h2 id="faq-title">{faq.title}</h2>
        </div>

        <div className={styles.list}>
          {faq.items.map((item, i) => (
            <details key={item.q} className={styles.item} open={i === 0}>
              <summary>
                <span>{item.q}</span>
                <span className={styles.toggle} aria-hidden="true">
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
