import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, Empty, Page, PageHead } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { ButtonLink } from "@/components/ui/Button";
import { load, requireRole } from "@/lib/server";
import type { ProfileView } from "@/lib/types";
import s from "../profile.module.css";
import { ItemLenses, SkillConfirmList } from "./SkillConfirm";

export const metadata: Metadata = { title: "Konfirmasi keahlian" };

/** Prototype "v-confirm": every found skill comes with its quote; claimed-only skills are marked. */
export default async function ConfirmPage() {
  const me = await requireRole("volunteer");
  const view = await load<ProfileView>("/api/volunteer/profile-view");
  if (!view.analysis || view.analysis.status !== "done") redirect(view.analysis ? "/relawan/analisis" : "/relawan/profil");

  const found = view.skills.filter((x) => x.status === "evidenced");
  const claimedOnly = view.skills.filter((x) => x.status === "claimed");

  return (
    <VolunteerShell me={me}>
      <Page width="mid">
        <PageHead
          title="Kami menemukan keahlian ini di pekerjaan Anda"
          sub="Cek satu per satu. Koreksi kalau ada yang salah. Setiap koreksi membantu kami memperbaiki analisis berikutnya."
        />

        {found.length ? (
          <SkillConfirmList skills={found} />
        ) : (
          <Card>
            <Empty
              icon="search"
              title="Belum ada keahlian yang terbukti"
              action={<ButtonLink href="/relawan/onboarding?langkah=2">Tambah atau perjelas pengalaman</ButtonLink>}
            >
              Kami tidak menemukan kutipan di pengalaman dan proyek Anda yang menunjukkan keahlian dari daftar. Coba ceritakan lebih
              rinci apa yang Anda kerjakan dan alat apa yang dipakai.
            </Empty>
          </Card>
        )}

        {claimedOnly.map((x) => (
          <div key={x.skill_id} className={s.claimedCard}>
            <div className={s.skillHead}>
              <div className={s.skillName}>
                <h3 style={{ fontSize: 17, fontWeight: 800 }}>{x.label}</h3>
                <span className={s.chipSoft}>Hanya diklaim</span>
              </div>
            </div>
            <p className={s.note} style={{ fontSize: 14.5 }}>
              Anda menulis keahlian ini, tapi belum ada item yang menunjukkannya. Bobotnya lebih kecil daripada keahlian yang terbukti.
            </p>
            <div>
              <ButtonLink href="/relawan/onboarding?langkah=3" variant="outline" size="sm" icon="plus">
                Tambah proyek yang menunjukkannya
              </ButtonLink>
            </div>
          </div>
        ))}

        <Card title="Yang ditunjukkan setiap item ke UMKM">
          <ItemLenses items={view.items.filter((i) => i.analysed)} />
        </Card>

        <div className={s.actions} style={{ justifyContent: "flex-end" }}>
          <ButtonLink href="/relawan/profil" variant="ghost" size="lg">
            Lihat profil saya
          </ButtonLink>
          <ButtonLink href="/relawan?selesai=1" size="lg" arrow>
            Selesaikan profil
          </ButtonLink>
        </div>
      </Page>
    </VolunteerShell>
  );
}
