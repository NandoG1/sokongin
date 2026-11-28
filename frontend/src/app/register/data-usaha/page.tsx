import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import f from "@/components/auth/authForm.module.css";
import { Steps } from "@/components/ui/Steps";
import { LegalForm } from "@/components/umkm/LegalForm";
import { firstName } from "@/lib/format";
import { requireRole } from "@/lib/server";

export const metadata: Metadata = { title: "Data usaha" };

/** Registration step 2 for business owners (prototype "signup", step 2). */
export default async function LegalStepPage() {
  const me = await requireRole("umkm", { allowUnverified: true });
  if (me.umkm?.verification !== "none") redirect("/umkm");

  return (
    <AuthShell size="lg">
      <div className={f.steps}>
        <Steps steps={me.user.email_verified ? ["Akun", "Data usaha"] : ["Akun", "Data usaha", "Kode verifikasi"]} current={1} />
      </div>
      <div className={f.head}>
        <p className={f.eyebrow}>Halo, {firstName(me.user.full_name)}</p>
        <h1 className={f.title}>Data legalitas usaha</h1>
        <p className={f.sub}>Satu langkah lagi. Siapkan KTP dan NIB Anda.</p>
      </div>
      <LegalForm mode="register" askOwnerName={!me.user.has_password} ownerNameDefault={me.user.full_name} />
    </AuthShell>
  );
}
