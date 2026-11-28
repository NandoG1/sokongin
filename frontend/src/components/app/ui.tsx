import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import s from "./ui.module.css";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Page({ children, width = "wide" }: { children: ReactNode; width?: "narrow" | "mid" | "wide" }) {
  return (
    <main id="konten" className={s.page} data-width={width}>
      {children}
    </main>
  );
}

export function PageHead({
  eyebrow,
  title,
  sub,
  action,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={s.head}>
      <div className={s.headText}>
        {eyebrow ? <p className={s.eyebrow}>{eyebrow}</p> : null}
        <h1 className={s.title}>{title}</h1>
        {sub ? <p className={s.sub}>{sub}</p> : null}
      </div>
      {action ? <div className={s.headAction}>{action}</div> : null}
    </div>
  );
}

export function Card({
  children,
  title,
  action,
  className,
  tone,
  pad = "md",
}: {
  children: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  tone?: "highlight" | "flat" | "locked";
  pad?: "md" | "lg";
}) {
  return (
    <section className={cx(s.card, className)} data-tone={tone} data-pad={pad}>
      {title || action ? (
        <div className={s.cardHead}>
          {title ? <h2 className={s.cardTitle}>{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export type Tone = "ok" | "warn" | "danger" | "info" | "neutral" | "brand";

export function Banner({
  tone,
  icon,
  title,
  children,
  action,
}: {
  tone: Exclude<Tone, "neutral" | "brand">;
  icon: IconName;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={s.banner} data-tone={tone} role={tone === "danger" ? "alert" : "status"}>
      <span className={s.bannerIcon} aria-hidden="true">
        <Icon name={icon} size={20} />
      </span>
      <div className={s.bannerText}>
        <h2>{title}</h2>
        {children ? <div className={s.bannerBody}>{children}</div> : null}
      </div>
      {action ? <div className={s.bannerAction}>{action}</div> : null}
    </div>
  );
}

export function Pill({ tone = "neutral", icon, children }: { tone?: Tone; icon?: IconName; children: ReactNode }) {
  return (
    <span className={s.pill} data-tone={tone}>
      {icon ? <Icon name={icon} size={14} strokeWidth={2.4} /> : null}
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: "pending" | "approved" | "rejected" }) {
  if (status === "approved")
    return (
      <Pill tone="ok" icon="check">
        Disetujui
      </Pill>
    );
  if (status === "rejected")
    return (
      <Pill tone="danger" icon="close">
        Ditolak
      </Pill>
    );
  return (
    <Pill tone="warn" icon="clock">
      Menunggu
    </Pill>
  );
}

export function KeyValue({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl className={s.kv}>
      {rows.map(([k, v], i) => (
        <div key={i} className={s.kvRow}>
          <dt>{k}</dt>
          <dd>{v ?? <span className={s.muted}>Belum diisi</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export type TimelineStep = { title: string; sub: string; state: "done" | "current" | "bad" | "todo" };

export function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className={s.timeline}>
      {steps.map((st) => (
        <li key={st.title} data-state={st.state}>
          <span className={s.tlDot} aria-hidden="true">
            {st.state === "done" ? (
              <Icon name="check" size={14} strokeWidth={3} />
            ) : st.state === "current" ? (
              <Icon name="clock" size={14} strokeWidth={2.4} />
            ) : st.state === "bad" ? (
              <Icon name="close" size={14} strokeWidth={3} />
            ) : null}
          </span>
          <span className={s.tlText}>
            <b>{st.title}</b>
            <span>{st.sub}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Verification progress used on the UMKM pages (prototype verifTimeline, WhatsApp step → email). */
export function verificationSteps(status: "pending" | "approved" | "rejected"): TimelineStep[] {
  return [
    { title: "Akun dibuat", sub: "Email terverifikasi", state: "done" },
    { title: "Data usaha dikirim", sub: "NIK, NIB, dan foto KTP", state: "done" },
    {
      title: "Diperiksa tim Sokongin",
      sub:
        status === "pending"
          ? "Sedang berjalan · biasanya ≤ 1×24 jam"
          : status === "rejected"
            ? "Ada data yang perlu diperbaiki"
            : "Selesai diperiksa",
      state: status === "pending" ? "current" : status === "rejected" ? "bad" : "done",
    },
    {
      title: "Akun terverifikasi",
      sub: status === "approved" ? "Semua fitur terbuka" : "Semua fitur terbuka setelah tahap ini",
      state: status === "approved" ? "done" : "todo",
    },
  ];
}

export function Empty({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={s.empty}>
      <span className={s.emptyIcon} aria-hidden="true">
        <Icon name={icon} size={24} />
      </span>
      <h3>{title}</h3>
      {children ? <p>{children}</p> : null}
      {action ? <div className={s.emptyAction}>{action}</div> : null}
    </div>
  );
}

export function IconTile({ icon, tone = "teal", size = 44 }: { icon: IconName; tone?: "teal" | "terracotta" | "ok" | "muted" | "yellow"; size?: number }) {
  return (
    <span className={s.tile} data-tone={tone} style={{ width: size, height: size }} aria-hidden="true">
      <Icon name={icon} size={Math.round(size * 0.48)} />
    </span>
  );
}

export function Grid({ children, cols = 2, className }: { children: ReactNode; cols?: 2 | 3 | 4 | "side"; className?: string }) {
  return (
    <div className={cx(s.grid, className)} data-cols={cols}>
      {children}
    </div>
  );
}

export function Muted({ children, small }: { children: ReactNode; small?: boolean }) {
  return <p className={cx(s.muted, small && s.small)}>{children}</p>;
}
