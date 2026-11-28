import type { Metadata } from "next";
import { Banner, Page, PageHead } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { REQUEST_STEPS } from "@/components/match/parts";
import { LockedFeature } from "@/components/umkm/LockedFeature";
import { Steps } from "@/components/ui/Steps";
import { getMeta, load, requireUmkm } from "@/lib/server";
import type { UmkmProfile } from "@/lib/types";
import { RequestForm } from "./RequestForm";

export const metadata: Metadata = { title: "Permintaan baru" };

/** Prototype "r1": the owner tells the problem in their own words. They never pick skills. */
export default async function NewRequestPage() {
  const me = await requireUmkm();
  if (me.umkm.verification !== "approved") return <LockedFeature me={me} title="Permintaan bantuan" />;
  const [meta, profile] = await Promise.all([getMeta(), load<UmkmProfile>("/api/umkm/profile")]);

  return (
    <UmkmShell me={me}>
      <Page width="narrow">
        <Steps steps={REQUEST_STEPS} current={0} />
        <PageHead title="Apa yang ingin Anda perbaiki?" sub="Ceritakan dengan bahasa sehari-hari. Kami yang menyimpulkan bantuan teknologi seperti apa yang Anda butuhkan." />
        {!meta.ai_enabled ? (
          <Banner tone="warn" icon="alert" title="AI belum aktif di server ini">
            Permintaan bantuan dibaca oleh AI. Fitur ini bisa dipakai setelah GEMINI_API_KEY diisi.
          </Banner>
        ) : null}
        <RequestForm meta={meta} about={profile.description ?? ""} disabled={!meta.ai_enabled} />
      </Page>
    </UmkmShell>
  );
}
