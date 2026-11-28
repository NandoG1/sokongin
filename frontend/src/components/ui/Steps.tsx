import { Icon } from "./Icon";
import s from "./Steps.module.css";

/** Numbered progress for multi-step forms. Phones see a compact "2 dari 6" bar. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  const pct = Math.round(((current + 1) / steps.length) * 100);
  return (
    <nav className={s.wrap} aria-label="Langkah pendaftaran">
      <ol className={s.list}>
        {steps.map((label, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={label} className={s.item} data-state={state} aria-current={state === "current" ? "step" : undefined}>
              <span className={s.dot} aria-hidden="true">
                {state === "done" ? <Icon name="check" size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span className={s.label}>{label}</span>
              {state === "done" ? <span className="visually-hidden"> (selesai)</span> : null}
            </li>
          );
        })}
      </ol>
      <div className={s.compact}>
        <span>
          Langkah {current + 1} dari {steps.length} · <b>{steps[current]}</b>
        </span>
        <span className={s.bar}>
          <i style={{ width: `${pct}%` }} />
        </span>
      </div>
    </nav>
  );
}
