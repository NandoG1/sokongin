import { Banner } from "@/components/app/ui";
import { ButtonLink } from "@/components/ui/Button";
import type { ProfileSkill, ProfileView } from "@/lib/types";
import s from "../profile.module.css";
import { ReanalyzeButton } from "./Reanalyze";

const fmt = (v: number) => v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Meter({ skill }: { skill: ProfileSkill }) {
  const v = skill.proficiency ?? 0;
  const items = new Set(skill.evidence.map((e) => e.item_id)).size;
  const sub =
    skill.status === "evidenced"
      ? `Terbukti · ${items} item${skill.user_confirmed === false ? " · Anda tandai tidak tepat" : skill.user_confirmed ? " · sudah Anda periksa" : ""}`
      : "Hanya diklaim";
  return (
    <div className={s.meter}>
      <div className={s.meterTop}>
        <b>{skill.label}</b>
        <span>{fmt(v)}</span>
      </div>
      <div className={s.track} aria-hidden="true">
        <i style={{ width: `${Math.round(v * 100)}%` }} />
      </div>
      <span className={s.meterSub}>{sub}</span>
    </div>
  );
}

/** The state of the analysis, with the one action that makes sense next. */
export function AnalysisBanner({ view }: { view: ProfileView }) {
  const a = view.analysis;
  if (!view.ai_enabled) {
    return (
      <Banner tone="info" icon="info" title="Analisis AI belum aktif di server ini">
        Keahlian yang Anda tulis tetap tersimpan sebagai &ldquo;diklaim&rdquo;. Analisis bisa dijalankan setelah GEMINI_API_KEY diisi.
      </Banner>
    );
  }
  if (!view.has_evidence_items) {
    return (
      <Banner tone="warn" icon="briefcase" title="Belum ada pengalaman atau proyek" action={<ButtonLink href="/relawan/onboarding?langkah=2" size="sm">Tambah pengalaman</ButtonLink>}>
        Keahlian dibuktikan dari pengalaman dan proyek Anda. Tambahkan minimal satu dulu.
      </Banner>
    );
  }
  if (!a) {
    return (
      <Banner tone="info" icon="zap" title="Profil Anda belum dianalisis" action={<ReanalyzeButton label="Analisis profil saya" />}>
        AI kami mencari keahlian di setiap pengalaman dan proyek, lengkap dengan kutipan buktinya dari teks Anda.
      </Banner>
    );
  }
  if (a.status === "queued" || a.status === "running") {
    return (
      <Banner tone="info" icon="clock" title="Analisis sedang berjalan" action={<ButtonLink href="/relawan/analisis" size="sm">Lihat progres</ButtonLink>}>
        {a.items_done}/{a.items_total} item sudah dibaca.
      </Banner>
    );
  }
  if (a.status === "failed") {
    return (
      <Banner tone="danger" icon="alert" title="Analisis terakhir belum berhasil" action={<ReanalyzeButton label="Coba lagi" />}>
        {a.error}
      </Banner>
    );
  }
  if (view.stale) {
    return (
      <Banner tone="warn" icon="refresh" title="Profil berubah sejak analisis terakhir" action={<ReanalyzeButton />}>
        Analisis ulang supaya keahlian dan buktinya sesuai dengan pengalaman terbaru Anda.
      </Banner>
    );
  }
  return null;
}
