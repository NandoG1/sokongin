import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Page } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { Steps } from "@/components/ui/Steps";
import { load, requireRole } from "@/lib/server";
import type { AnalysisState } from "@/lib/types";
import { AnalysisProgress } from "./AnalysisProgress";

export const metadata: Metadata = { title: "Analisis profil" };

/** Prototype "v-analyze". */
export default async function AnalysisPage() {
  const me = await requireRole("volunteer");
  const state = await load<AnalysisState>("/api/volunteer/analysis");
  if (!state.analysis) redirect("/relawan/onboarding?langkah=6");

  return (
    <VolunteerShell me={me}>
      <Page width="narrow">
        <Steps steps={["Dasar", "Pengalaman", "Portofolio", "Keahlian", "Tujuan", "Tinjau"]} current={5} />
        <AnalysisProgress initial={state} />
      </Page>
    </VolunteerShell>
  );
}
