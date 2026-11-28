import type { Metadata } from "next";
import { Banner, Card, Empty, Grid, KeyValue, Page, PageHead, Pill } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { ButtonLink } from "@/components/ui/Button";
import { firstName, labelOf } from "@/lib/format";
import { getMeta, load, requireRole } from "@/lib/server";
import type { Onboarding, ProfileView } from "@/lib/types";
import { AnalysisBanner } from "./profil/parts";
import s from "./relawan.module.css";

export const metadata: Metadata = { title: "Beranda relawan" };

const STEP_NAMES = ["Dasar", "Pengalaman", "Portofolio", "Keahlian", "Tujuan", "Tinjau"];

/** Prototype "v-dash". Invitations and matched projects need the matching pipeline,
 * which is not built yet, so those cards show honest empty states. */
export default async function VolunteerDashboard({ searchParams }: { searchParams: Promise<{ selesai?: string }> }) {
  const me = await requireRole("volunteer");
  const [{ selesai }, data, meta, view] = await Promise.all([
    searchParams,
    load<Onboarding>("/api/volunteer/onboarding"),
    getMeta(),
    load<ProfileView>("/api/volunteer/profile-view"),
  ]);
  const evidenced = view.skills.filter((x) => x.status === "evidenced" && x.user_confirmed !== false);
  const claimedOnly = view.skills.filter((x) => x.status === "claimed");
  const done = data.completed;
  const b = data.basics;

  return (
    <VolunteerShell me={me}>
      <Page>
        <PageHead
          eyebrow="Relawan"
          title={`Halo, ${firstName(me.user.full_name)}`}
          action={
            <span className={s.open}>
              Terbuka untuk undangan
              {done ? <Pill tone="ok">Aktif</Pill> : <Pill tone="warn">Belum aktif</Pill>}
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

        <Grid cols="side">
          <div className={s.stack}>
            <Card title="Undangan">
              <Empty icon="inbox" title="Belum ada undangan">
                Undangan dari UMKM terverifikasi akan muncul di sini, lengkap dengan peran dan alasan kenapa Anda cocok.
              </Empty>
            </Card>
            <Card title="Proyek yang cocok untuk Anda">
              <Empty icon="search" title="Pencocokan proyek belum aktif">
                Di versi ini, permintaan bantuan dari UMKM belum dibuka. Begitu aktif, proyek yang melatih keahlian di daftar
                belajar Anda tampil di sini.
              </Empty>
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
