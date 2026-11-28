import type { Metadata } from "next";
import { Banner, Card, Grid, KeyValue, Page, PageHead, StatusPill, Timeline, verificationSteps } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatBytes, formatDateTime, maskNib, maskNik } from "@/lib/format";
import { load, requireUmkm } from "@/lib/server";
import type { Verification } from "@/lib/types";
import s from "../umkm.module.css";

export const metadata: Metadata = { title: "Akun & verifikasi" };

/** Prototype "u-status": status, what was sent (masked), progress, what is unlocked. */
export default async function StatusPage({ searchParams }: { searchParams: Promise<{ dikirim?: string }> }) {
  const me = await requireUmkm();
  const [{ dikirim }, ver] = await Promise.all([searchParams, load<Verification>("/api/umkm/verification")]);
  const sub = ver.submission!;
  const v = sub.status;

  return (
    <UmkmShell me={me}>
      <Page width="mid">
        <PageHead title="Akun & verifikasi" sub={`${me.user.full_name} · ${me.user.email}`} />

        {dikirim ? (
          <Banner tone="info" icon="refresh" title="Data dikirim ulang">
            Status kembali &ldquo;Menunggu verifikasi&rdquo;. Tim kami akan memeriksanya lagi.
          </Banner>
        ) : null}

        {v === "approved" ? (
          <Banner
            tone="ok"
            icon="shield"
            title="Akun Anda terverifikasi"
            action={
              <ButtonLink href="/umkm" size="sm">
                Ke beranda
              </ButtonLink>
            }
          >
            Semua fitur Sokongin sudah terbuka. Anda bisa meminta bantuan dan mengundang relawan.
          </Banner>
        ) : v === "rejected" ? (
          <Banner
            tone="danger"
            icon="alert"
            title="Verifikasi belum berhasil"
            action={
              <ButtonLink href="/umkm/data-usaha" size="sm">
                Perbaiki data
              </ButtonLink>
            }
          >
            Alasan: <b>{sub.reject_reason}</b>
            {sub.reject_note ? <> · &ldquo;{sub.reject_note}&rdquo;</> : null}
          </Banner>
        ) : (
          <Banner tone="warn" icon="clock" title="Sedang diverifikasi">
            Tim Sokongin sedang memeriksa NIK dan NIB Anda. Biasanya selesai dalam 1×24 jam.
          </Banner>
        )}

        <Grid cols="side">
          <Card title="Data yang Anda kirim" action={<StatusPill status={v} />}>
            <KeyValue
              rows={[
                ["Nama usaha", sub.business_name],
                ["Pemilik", sub.owner_name],
                ["NIK", <span key="nik" className={s.mono}>{maskNik(sub.nik)}</span>],
                ["NIB", <span key="nib" className={s.mono}>{maskNib(sub.nib)}</span>],
                ["Foto KTP", sub.ktp_name ? `${sub.ktp_name} · ${formatBytes(sub.ktp_size)}` : formatBytes(sub.ktp_size)],
                ["Dikirim", formatDateTime(sub.submitted_at)],
                ["Kode pengajuan", <span key="code" className={s.mono}>{sub.code}</span>],
              ]}
            />
            <p className={s.note}>
              NIK dan NIB tidak pernah ditampilkan ke relawan.
              {ver.attempts > 1 ? ` Ini pengajuan ke-${ver.attempts}.` : ""}
            </p>
          </Card>
          <Card title="Progres">
            <Timeline steps={verificationSteps(v)} />
          </Card>
        </Grid>

        <Card title="Yang bisa Anda lakukan">
          <Grid cols={2}>
            <ul className={s.canDo}>
              <li>
                <h3 style={{ color: "var(--ok)" }}>Sudah bisa sekarang</h3>
              </li>
              {["Melengkapi profil usaha", "Membaca cara kerja & FAQ", "Memperbaiki data kalau diminta tim verifikasi"].map((t) => (
                <li key={t}>
                  <Icon name="check" size={18} style={{ color: "var(--ok)" }} />
                  {t}
                </li>
              ))}
            </ul>
            <ul className={s.canDo}>
              <li>
                <h3 style={{ color: v === "approved" ? "var(--ok)" : "var(--warn)" }}>
                  {v === "approved" ? "Sudah terbuka" : "Terbuka setelah terverifikasi"}
                </h3>
              </li>
              {["Meminta bantuan (permintaan baru)", "Melihat rekomendasi relawan", "Mengundang relawan & ruang kerja"].map((t) => (
                <li key={t}>
                  <Icon
                    name={v === "approved" ? "check" : "lock"}
                    size={18}
                    style={{ color: v === "approved" ? "var(--ok)" : "var(--ink-soft)" }}
                  />
                  {t}
                </li>
              ))}
            </ul>
          </Grid>
        </Card>
      </Page>
    </UmkmShell>
  );
}
