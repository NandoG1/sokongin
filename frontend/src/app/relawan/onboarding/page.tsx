import type { Metadata } from "next";
import { Page, PageHead } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { firstName } from "@/lib/format";
import { getMeta, load, requireRole } from "@/lib/server";
import type { Onboarding } from "@/lib/types";
import { OnboardingWizard } from "./OnboardingWizard";

export const metadata: Metadata = { title: "Profil relawan" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ langkah?: string }> }) {
  const me = await requireRole("volunteer");
  const langkah = Number((await searchParams).langkah);
  const startStep = Number.isInteger(langkah) && langkah >= 1 && langkah <= 6 ? langkah - 1 : undefined;
  const [data, meta] = await Promise.all([load<Onboarding>("/api/volunteer/onboarding"), getMeta()]);

  return (
    <VolunteerShell me={me}>
      <Page width="narrow">
        <PageHead
          eyebrow={data.completed ? "Profil saya" : `Halo, ${firstName(me.user.full_name)}`}
          title={data.completed ? "Ubah profil relawan" : "Lengkapi profil relawan"}
          sub={
            data.completed
              ? "Perubahan tersimpan per langkah."
              : "Sekitar 5 menit. Setiap langkah langsung tersimpan, jadi aman kalau mau dilanjutkan nanti."
          }
        />
        <OnboardingWizard initial={data} meta={meta} startStep={startStep} />
      </Page>
    </VolunteerShell>
  );
}
