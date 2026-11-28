import Image from "next/image";
import { Icon, type IconName } from "@/components/ui/Icon";
import { howItWorks } from "@/content/landing";
import styles from "./HowItWorks.module.css";

type Lane = {
  key: string;
  icon: IconName;
  title: string;
  steps: readonly { strong: string; rest: string }[];
};

export function HowItWorks() {
  const [umkm, relawan] = howItWorks.lanes;

  const lane = (l: Lane) => (
    <div className={styles.lane} data-side={l.key} id={l.key === "relawan" ? "relawan" : undefined}>
      <div className={styles.laneHead}>
        <span className={styles.laneIcon}>
          <Icon name={l.icon} size={22} />
        </span>
        <h3>{l.title}</h3>
      </div>
      <ol className={styles.steps}>
        {l.steps.map((s, i) => (
          <li key={s.strong}>
            <span className={styles.num} aria-hidden="true">
              {i + 1}
            </span>
            <p>
              <strong>{s.strong}</strong>
              {s.rest ? <span className={styles.rest}> {s.rest}</span> : null}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <section id={howItWorks.id} className={styles.section} aria-labelledby="how-title">
      <div className="container">
        <div className={styles.head}>
          <h2 id="how-title">
            <span className="visually-hidden">{howItWorks.kicker}: </span>
            {howItWorks.title}
          </h2>
          <p>{howItWorks.sub}</p>
        </div>

        <div className={styles.grid}>
          {lane(umkm)}

          <div className={styles.join}>
            <span className={styles.arrow} data-dir="right" aria-hidden="true" />
            <span className={styles.mark}>
              <Image src="/brand/logo-mark.png" alt="" width={258} height={243} />
            </span>
            <span className={styles.arrow} data-dir="left" aria-hidden="true" />
            <span className={styles.joinLabel}>{howItWorks.joinLabel}</span>
          </div>

          {lane(relawan)}
        </div>
      </div>
    </section>
  );
}
