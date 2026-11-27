import { Icon } from "@/components/ui/Icon";
import { values } from "@/content/landing";
import styles from "./Values.module.css";

export function Values() {
  return (
    <section className={styles.band} aria-labelledby="values-title">
      <div className="container">
        <h2 id="values-title" className="visually-hidden">
          Kenapa Sokongin
        </h2>
        <ul className={styles.grid}>
          {values.map((v) => (
            <li key={v.label} className={styles.item}>
              <div className={styles.top}>
                <span className={styles.icon}>
                  <Icon name={v.icon} size={24} />
                </span>
                <span className={styles.label}>{v.label}</span>
              </div>
              <h3>{v.title}</h3>
              <p>{v.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
