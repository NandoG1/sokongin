import type { Metadata } from "next";
import { Banner, Card, Page, PageHead } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { getMeta, load, requireUmkm } from "@/lib/server";
import type { UmkmProfile } from "@/lib/types";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Profil usaha" };

export default async function ProfilePage() {
  const me = await requireUmkm();
  const [profile, meta] = await Promise.all([load<UmkmProfile>("/api/umkm/profile"), getMeta()]);

  return (
    <UmkmShell me={me}>
      <Page width="narrow">
        <PageHead title="Ceritakan tentang usaha Anda" sub="Sekitar 2 menit. Bisa diubah kapan saja." />
        {me.umkm.verification === "pending" ? (
          <Banner tone="warn" icon="clock" title="Akun Anda sedang diverifikasi">
            Tidak apa-apa, profil usaha bisa diisi sekarang.
          </Banner>
        ) : null}
        <Card pad="lg">
          <ProfileForm initial={profile} meta={meta} />
        </Card>
      </Page>
    </UmkmShell>
  );
}
