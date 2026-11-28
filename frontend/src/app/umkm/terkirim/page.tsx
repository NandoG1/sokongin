import type { Metadata } from "next";
import { Banner, Card, IconTile, Page, Timeline, verificationSteps } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { ButtonLink } from "@/components/ui/Button";
import { requireUmkm } from "@/lib/server";
import s from "../umkm.module.css";

export const metadata: Metadata = { title: "Pendaftaran terkirim" };

/** Prototype "u-submitted": account exists, status pending, nudge to fill the business profile. */
export default async function SubmittedPage() {
  const me = await requireUmkm();
  const status = me.umkm.verification === "none" ? "pending" : me.umkm.verification;

  return (
    <UmkmShell me={me}>
      <Page width="narrow">
        <Card pad="lg">
          <div className={s.doneHead}>
            <IconTile icon="check" tone="ok" size={56} />
            <div>
              <h1 className={s.doneTitle}>Akun berhasil dibuat</h1>
              <p className={s.lead}>
                Data usaha <b>{me.umkm.business_name}</b> sudah kami terima dan sedang diperiksa tim Sokongin. Biasanya
                selesai dalam <b>1×24 jam</b>. Status terbaru selalu tampil di beranda akun Anda.
              </p>
            </div>
          </div>

          <Timeline steps={verificationSteps(status)} />

          {me.umkm.profile_completed ? null : (
            <Banner tone="info" icon="zap" title="Sambil menunggu, isi profil usaha">
              Butuh sekitar 2 menit. Profil ini dipakai otomatis setiap kali Anda meminta bantuan.
            </Banner>
          )}

          <div className={s.actions}>
            {me.umkm.profile_completed ? (
              <ButtonLink href="/umkm" size="lg" arrow>
                Ke beranda
              </ButtonLink>
            ) : (
              <>
                <ButtonLink href="/umkm/profil" size="lg" arrow>
                  Isi profil usaha
                </ButtonLink>
                <ButtonLink href="/umkm" variant="ghost" size="lg">
                  Nanti saja, ke beranda
                </ButtonLink>
              </>
            )}
          </div>
        </Card>
      </Page>
    </UmkmShell>
  );
}
