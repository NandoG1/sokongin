import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Banner, Card, Page, PageHead } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { LegalForm } from "@/components/umkm/LegalForm";
import { load, requireUmkm } from "@/lib/server";
import type { Verification } from "@/lib/types";

export const metadata: Metadata = { title: "Perbaiki data usaha" };

/** Prototype "u-legal": after a rejection, fix and resend without making a new account. */
export default async function FixLegalPage() {
  const me = await requireUmkm();
  if (me.umkm.verification !== "rejected") redirect("/umkm/status");
  const ver = await load<Verification>("/api/umkm/verification");
  const sub = ver.submission!;

  return (
    <UmkmShell me={me}>
      <Page width="narrow">
        <PageHead title="Perbaiki data usaha" sub="Ubah yang perlu diperbaiki, lalu kirim ulang. Akun Anda tetap sama." />
        <Banner tone="danger" icon="alert" title="Alasan dari tim verifikasi">
          {sub.reject_reason}
          {sub.reject_note ? <> · &ldquo;{sub.reject_note}&rdquo;</> : null}
        </Banner>
        <Card pad="lg">
          <LegalForm
            mode="resubmit"
            initial={{ business_name: sub.business_name, nik: sub.nik, nib: sub.nib, ktp_name: sub.ktp_name ?? "Foto KTP sebelumnya" }}
            askOwnerName
            ownerNameDefault={sub.owner_name}
          />
        </Card>
      </Page>
    </UmkmShell>
  );
}
