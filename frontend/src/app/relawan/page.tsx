import type { Metadata } from "next";
import Link from "next/link";
import { Banner, Card, Empty, Grid, KeyValue, Page, PageHead, Pill } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { ScoreRing } from "@/components/match/parts";
import m from "@/components/match/match.module.css";
import { ButtonLink } from "@/components/ui/Button";
import { firstName, formatDate, labelOf } from "@/lib/format";
import { getMeta, load, requireRole } from "@/lib/server";
import type { Onboarding, Opportunities, ProfileView, VolunteerInvitations } from "@/lib/types";
import { AnalysisBanner } from "./profil/parts";
import { ResumeInvites } from "./proyek/VolunteerActions";
import s from "./relawan.module.css";

export const metadata: Metadata = { title: "Beranda relawan" };

const STEP_NAMES = ["Dasar", "Pengalaman", "Portofolio", "Keahlian", "Tujuan", "Tinjau"];

/** Prototype "v-dash": waiting invitations, active projects and the best-matching open roles. */
export default async function VolunteerDashboard({ searchParams }: { searchParams: Promise<{ selesai?: string }> }) {
  const me = await requireRole("volunteer");
  const [{ selesai }, data, meta, view, ops, inv] = await Promise.all([
    searchParams,
    load<Onboarding>("/api/volunteer/onboarding"),
    getMeta(),
    load<ProfileView>("/api/volunteer/profile-view"),
    load<Opportunities>("/api/volunteer/opportunities"),
    load<VolunteerInvitations>("/api/volunteer/invitations"),
  ]);
  const accepted = inv.answered.filter((i) => i.status === "accepted");
  const evidenced = view.skills.filter((x) => x.status === "evidenced" && x.user_confirmed !== false);
  const claimedOnly = view.skills.filter((x) => x.status === "claimed");
  const done = data.completed;
  const b = data.basics;

  return (
    <VolunteerShell me={me} invites={inv.waiting.length}>
      <Page>
        <PageHead
          eyebrow="Relawan"
          title={`Halo, ${firstName(me.user.full_name)}`}
          action={
            <span className={s.open}>
              Terbuka untuk undangan
              {!done ? <Pill tone="warn">Belum aktif</Pill> : ops.paused_until ? <Pill>Dijeda</Pill> : <Pill tone="ok">Aktif</Pill>}
            </span>
          }
        />

        {selesai ? (
          <Banner tone="ok" icon="check" title="Profil relawan tersimpan">
            Terima kasih. Profil Anda siap dipakai untuk pencocokan dengan UMKM.
          </Banner>
        ) : null}

        {!done ? (
          <Banner
            tone="warn"
            icon="user"
            title="Profil Anda belum lengkap"
            action={
              <ButtonLink href="/relawan/onboarding" size="sm" arrow>
                Lanjutkan profil
              </ButtonLink>
            }
          >
            UMKM baru bisa menemukan Anda setelah profil lengkap. Terakhir sampai langkah{" "}
            <b>
              {Math.min(data.step, 5) + 1}. {STEP_NAMES[Math.min(data.step, 5)]}
            </b>{" "}
            dari 6.
          </Banner>
        ) : null}

        {done ? <AnalysisBanner view={view} /> : null}

        {done && view.analysis?.status === "done" ? (
          <Card tone="flat" title="Kekuatan profil" action={<ButtonLink href="/relawan/profil" size="sm" variant="outline">{claimedOnly.length ? "Perbaiki profil" : "Lihat profil"}</ButtonLink>}>
            <p className={s.strength}>
              <b>{evidenced.length}</b> keahlian terbukti dari pengalaman Anda
              {evidenced.length ? <> ({evidenced.slice(0, 3).map((x) => x.label.toLowerCase()).join(", ")}{evidenced.length > 3 ? ", …" : ""})</> : null}.
              {claimedOnly.length ? (
                <>
                  {" "}
                  {claimedOnly.length} keahlian yang diklaim belum ada buktinya: <b>{claimedOnly.map((x) => x.label).join(", ")}</b>.
                </>
              ) : null}
            </p>
          </Card>
        ) : null}

        {ops.paused_until ? (
          <Banner tone="info" icon="clock" title={`Undangan dijeda sampai ${formatDate(ops.paused_until)}`} action={<ResumeInvites />}>
            Selama dijeda, Anda tidak direkomendasikan ke UMKM. Anda tetap bisa melihat proyek.
          </Banner>
        ) : null}

        <Grid cols="side">
          <div className={s.stack}>
            <Card
              tone={inv.waiting.length ? "highlight" : undefined}
              title={inv.waiting.length ? `Undangan menunggu (${inv.waiting.length})` : "Undangan"}
              action={inv.answered.length || inv.closed.length ? <ButtonLink href="/relawan/undangan" size="sm" variant="ghost">Semua</ButtonLink> : undefined}
            >
              {inv.waiting.length ? (
                <div className={m.divided} style={{ display: "grid", gap: 12 }}>
                  {inv.waiting.map((i) => (
                    <div key={i.id} className={m.between}>
                      <div>
                        <b>
                          {i.business} · {i.role_name}
                        </b>
                        <p className={m.small}>Jawab sebelum {formatDate(i.expires_at)}</p>
                      </div>
                      <ButtonLink href={`/relawan/proyek/${i.role_id}`} size="sm">
                        Lihat
                      </ButtonLink>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty icon="inbox" title="Belum ada undangan">
                  Undangan dari UMKM terverifikasi akan muncul di sini dan kami kabari lewat email.
                </Empty>
              )}
            </Card>
            {accepted.length ? (
              <Card title="Proyek aktif">
                <div className={m.divided} style={{ display: "grid", gap: 12 }}>
                  {accepted.map((i) => (
                    <div key={i.id} className={m.between}>
                      <b>
                        {i.business} · {i.role_name}
                      </b>
                      <ButtonLink href={`/relawan/proyek/${i.role_id}`} size="sm" variant="outline">
                        Lihat kontak
                      </ButtonLink>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}
            <Card title="Proyek yang cocok untuk Anda" action={ops.items.length ? <ButtonLink href="/relawan/proyek" size="sm" variant="ghost">Lihat semua</ButtonLink> : undefined}>
              {ops.items.length ? (
                <div className={m.list}>
                  {ops.items.slice(0, 2).map((o) => (
                    <Link key={o.role_id} href={`/relawan/proyek/${o.role_id}`} className={m.rowLink}>
                      <div className={m.rowHead}>
                        <h3>{o.role_name}</h3>
                        <ScoreRing value={o.h} size={44} />
                      </div>
                      <p className={m.small}>
                        {o.business} · {labelOf(meta.work_modes, o.work_mode)?.toLowerCase()} · {o.hours_per_week} jam/minggu
                      </p>
                      {o.practice.length ? (
                        <p>
                          <Pill tone="info">Praktik: {o.practice.join(", ")} (ada di daftar belajar Anda)</Pill>
                        </p>
                      ) : null}
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty icon="search" title={done ? "Belum ada proyek yang cocok" : "Lengkapi profil dulu"}>
                  {done
                    ? "Proyek muncul di sini begitu UMKM terverifikasi mempublikasikan permintaan yang sesuai dengan cara kerja dan waktu Anda."
                    : "Kami mencocokkan proyek dari pengalaman, keahlian, dan tujuan Anda."}
                </Empty>
              )}
            </Card>
          </div>

          <Card title="Ringkasan profil" action={<ButtonLink href="/relawan/onboarding" variant="ghost" size="sm" icon="edit">Ubah</ButtonLink>}>
            <KeyValue
              rows={[
                ["Kota", b.city],
                ["Ketersediaan", b.hours_per_week ? `${b.hours_per_week} jam/minggu · ${labelOf(meta.work_modes, b.work_mode)?.toLowerCase()}` : null],
                ["Pengalaman", data.items.experience.length ? `${data.items.experience.length} item` : null],
                ["Portofolio", data.items.portfolio.length ? `${data.items.portfolio.length} proyek` : null],
                ["Sertifikat", data.items.certificate.length ? `${data.items.certificate.length}` : null],
                ["Tujuan", labelOf(meta.target_roles, data.goals.target_role)],
              ]}
            />
          </Card>
        </Grid>
      </Page>
    </VolunteerShell>
  );
}
