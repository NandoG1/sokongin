import Link from "next/link";
import type { CSSProperties } from "react";
import { Pill, type Tone } from "@/components/app/ui";
import { firstName } from "@/lib/format";
import type { Candidate, Facets, Project, ProjectStatus } from "@/lib/types";
import s from "./match.module.css";

const fmt = (v: number) => v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Prototype NEWSTEPS (r1–r5). */
export const REQUEST_STEPS = ["Ceritakan", "Pertanyaan", "Cek kebutuhan", "Tim & peran", "Publikasikan"];

/** Two-way match score H (0–100), prototype "ring". */
export function ScoreRing({ value, size = 64 }: { value: number; size?: number }) {
  const pct = Math.round(value * 100);
  return (
    <span
      className={`${s.ring} ${size < 56 ? s.ringSm : ""}`}
      style={{ "--v": value, width: size, height: size } as CSSProperties}
      role="img"
      aria-label={`Skor kecocokan ${pct} dari 100`}
    >
      <span>{pct}</span>
    </span>
  );
}

export function FacetMeter({ label, value, tone }: { label: string; value: number | null; tone?: "accent" }) {
  return (
    <div className={s.meter} data-tone={tone} data-empty={value === null || undefined}>
      <span>{label}</span>
      <span className={s.bar} aria-hidden="true">
        <i style={{ width: `${Math.round((value ?? 0) * 100)}%` }} />
      </span>
      <b>{value === null ? "—" : fmt(value)}</b>
    </div>
  );
}

/** "Cocok dengan kebutuhan Anda" (S_uv facets) next to "Minat relawan" (S_vu). */
export function FacetBlock({ facets, suv, svu, goalText }: { facets: Facets; suv: number; svu: number; goalText: string }) {
  return (
    <div className={s.facets}>
      <div className={s.facetCol}>
        <b>Cocok dengan kebutuhan · {fmt(suv)}</b>
        <FacetMeter label="Keahlian" value={facets.skill} />
        <FacetMeter label="Tugas serupa" value={facets.responsibility} />
        <FacetMeter label="Usaha serupa" value={facets.context} />
        <FacetMeter label="Waktu tersedia" value={facets.availability} />
      </div>
      <div className={s.facetCol}>
        <b>Minat relawan · {fmt(svu)}</b>
        <FacetMeter label="Sesuai tujuan" value={svu} tone="accent" />
        <p>{goalText}</p>
      </div>
    </div>
  );
}

/** Explanation chain: need -> skill -> evidence (§6.5). */
export function Chain({ steps }: { steps: string[] }) {
  return (
    <p className={s.chain}>
      <b>Alasannya:</b>
      {steps.map((st, i) => (
        <span key={i} style={{ display: "contents" }}>
          <span className={s.step} data-kind={i === 0 ? "need" : i === 1 ? "skill" : undefined}>
            {st}
          </span>
          {i < steps.length - 1 ? (
            <span className={s.arrow} aria-hidden="true">
              →
            </span>
          ) : null}
        </span>
      ))}
    </p>
  );
}

export function projectStatus(status: ProjectStatus, teamDone = false): { label: string; tone: Tone } {
  switch (status) {
    case "analyzing":
    case "deriving":
      return { label: "Sedang dibaca AI", tone: "info" };
    case "questions":
      return { label: "Perlu jawaban Anda", tone: "warn" };
    case "review":
      return { label: "Perlu dicek", tone: "warn" };
    case "failed":
      return { label: "Gagal dibaca", tone: "danger" };
    case "closed":
      return { label: "Ditutup", tone: "neutral" };
    default:
      return teamDone ? { label: "Tim lengkap", tone: "ok" } : { label: "Tim sedang dibentuk", tone: "brand" };
  }
}

export function ProjectStatusPill({ status, teamDone }: { status: ProjectStatus; teamDone?: boolean }) {
  const st = projectStatus(status, teamDone);
  return <Pill tone={st.tone}>{st.label}</Pill>;
}

export function ProjectTabs({
  projectId,
  current,
  invites,
}: {
  projectId: number;
  current: "summary" | "recs" | "invites";
  invites?: number;
}) {
  const tabs = [
    { key: "summary", label: "Ringkasan", href: `/umkm/proyek/${projectId}` },
    { key: "recs", label: "Rekomendasi relawan", href: `/umkm/proyek/${projectId}/rekomendasi` },
    { key: "invites", label: "Undangan", href: `/umkm/proyek/${projectId}/undangan`, count: invites },
  ];
  return (
    <nav className={s.tabs} aria-label="Bagian proyek">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} className={s.tab} aria-current={t.key === current ? "page" : undefined}>
          {t.label}
          {t.count ? <span className={s.count}>{t.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

export function InvitationPill({ status }: { status: string }) {
  if (status === "sent")
    return (
      <Pill tone="warn" icon="clock">
        Menunggu jawaban
      </Pill>
    );
  if (status === "accepted")
    return (
      <Pill tone="ok" icon="check">
        Menerima
      </Pill>
    );
  if (status === "declined")
    return (
      <Pill tone="danger" icon="close">
        Menolak
      </Pill>
    );
  if (status === "withdrawn") return <Pill>Ditutup, peran terisi</Pill>;
  return <Pill>Kedaluwarsa</Pill>;
}

export const fmtScore = fmt;

/** Prototype invite modal: "Ditulis otomatis dari permintaan Anda". */
export function inviteMessage(p: Project, roleName: string, c: Pick<Candidate, "name" | "chain">) {
  const about = p.about.split(/(?<=[.!?])\s/)[0]?.replace(/[.!?]$/, "") ?? "";
  const evidence = c.chain && c.chain.length > 2 && !c.chain[2].startsWith("Hanya") ? ` di "${c.chain[2]}"` : "";
  return `Halo ${firstName(c.name)}, ${about.charAt(0).toLowerCase()}${about.slice(1)}. Pengalaman Anda${evidence} terlihat pas untuk peran ${roleName}. Mau bantu?`;
}

