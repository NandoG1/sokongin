import { Card, Empty, Page } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { ButtonLink } from "@/components/ui/Button";
import type { Me } from "@/lib/types";

/** Prototype "locked" wrapper: what a feature page shows before verification. Once the
 * account is verified the feature itself is not built yet in this version, so say so. */
export function LockedFeature({ me, title }: { me: Me; title: string }) {
  const v = me.umkm?.verification;
  let body;
  if (v === "rejected") {
    body = (
      <Empty
        icon="alert"
        title={`${title} masih terkunci`}
        action={
          <>
            <ButtonLink href="/umkm/data-usaha">Perbaiki data usaha</ButtonLink>
            <ButtonLink href="/umkm/status" variant="outline">
              Lihat status
            </ButtonLink>
          </>
        }
      >
        Verifikasi akun Anda belum berhasil: <b>{me.umkm?.reject_reason}</b>. Perbaiki data, lalu kirim ulang.
      </Empty>
    );
  } else if (v === "pending") {
    body = (
      <Empty
        icon="lock"
        title={`${title} terbuka setelah akun terverifikasi`}
        action={
          me.umkm?.profile_completed ? (
            <ButtonLink href="/umkm/status">Lihat status verifikasi</ButtonLink>
          ) : (
            <>
              <ButtonLink href="/umkm/profil">Lengkapi profil usaha</ButtonLink>
              <ButtonLink href="/umkm/status" variant="outline">
                Lihat status
              </ButtonLink>
            </>
          )
        }
      >
        Tim Sokongin sedang memeriksa NIK dan NIB Anda. Biasanya selesai dalam 1×24 jam.
        {me.umkm?.profile_completed ? null : " Sambil menunggu, Anda bisa melengkapi profil usaha."}
      </Empty>
    );
  } else {
    body = (
      <Empty icon="zap" title={`${title} sedang kami siapkan`} action={<ButtonLink href="/umkm">Kembali ke beranda</ButtonLink>}>
        Akun Anda sudah terverifikasi. Fitur ini belum tersedia di versi Sokongin saat ini.
      </Empty>
    );
  }

  return (
    <UmkmShell me={me}>
      <Page width="mid">
        <Card pad="lg">{body}</Card>
      </Page>
    </UmkmShell>
  );
}
