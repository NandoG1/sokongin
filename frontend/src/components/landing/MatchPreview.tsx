import Image from "next/image";
import { Sparkle } from "@/components/ui/Sparkle";
import { sampleMatch } from "@/content/landing";
import styles from "./MatchPreview.module.css";

const fmt = (v: number) =>
  v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Meter({ label, value, tone }: { label: string; value: number; tone: "teal" | "terracotta" }) {
  return (
    <div className={styles.meter} data-tone={tone}>
      <div className={styles.meterTop}>
        <span>{label}</span>
        <b>{fmt(value)}</b>
      </div>
      <div className={styles.track} aria-hidden="true">
        <i style={{ width: `${Math.round(value * 100)}%` }} />
      </div>
    </div>
  );
}

/** Hero picture: the brand illustration with a sample two-sided recommendation pinned on it. */
export function MatchPreview() {
  const m = sampleMatch;
  const v = m.volunteer;

  return (
    <figure className={styles.scene}>
      <svg className={styles.blob} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
        <path d="M318 52c62 46 82 150 44 236s-138 124-226 98S-8 282 6 190 84 54 160 30s96-24 158 22Z" />
      </svg>
      <Sparkle size={30} className={styles.sparkA} />
      <Sparkle size={16} className={styles.sparkB} color="var(--teal-500)" />

      <div className={styles.illus}>
        <Image
          src="/brand/illustration-help.png"
          alt="Ilustrasi relawan teknologi membantu pemilik warung lewat laptop"
          width={490}
          height={240}
          sizes="(max-width: 520px) 92vw, 490px"
          loading="eager"
          fetchPriority="high"
        />
      </div>

      <article className={styles.card} aria-label={m.label}>
        <header className={styles.cardHead}>
          <span className={styles.cardLabel}>{m.label}</span>
          <span className={styles.verdict}>
            <Sparkle size={14} />
            {m.verdict}
          </span>
        </header>

        <div className={styles.person}>
          <span className={styles.avatar} aria-hidden="true">
            {v.initials}
          </span>
          <div className={styles.who}>
            <p className={styles.name}>{v.name}</p>
            <p className={styles.meta}>{v.meta}</p>
          </div>
          <div
            className={styles.ring}
            style={{ background: `conic-gradient(var(--teal-700) ${v.score}%, var(--mint-100) 0)` }}
            role="img"
            aria-label={`Skor kecocokan ${v.score} dari 100`}
          >
            <span>{v.score}</span>
          </div>
        </div>

        <div className={styles.facets}>
          <div>
            <p className={styles.groupTitle}>{m.fitTitle}</p>
            {m.fit.map((f) => (
              <Meter key={f.label} label={f.label} value={f.value} tone="teal" />
            ))}
          </div>
          <div className={styles.interest}>
            <p className={styles.groupTitle}>{m.interestTitle}</p>
            {m.interest.map((f) => (
              <Meter key={f.label} label={f.label} value={f.value} tone="terracotta" />
            ))}
            <p className={styles.note}>{m.interestNote}</p>
          </div>
        </div>

        <div className={styles.reason}>
          <p className={styles.groupTitle}>{m.reasonTitle}</p>
          <ol className={styles.chain}>
            {m.reason.map((r) => (
              <li key={r.text} data-kind={r.kind}>
                {"tag" in r ? <b>{r.tag}</b> : null}
                {r.text}
              </li>
            ))}
          </ol>
        </div>
      </article>
    </figure>
  );
}
