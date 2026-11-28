import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import f from "@/components/auth/authForm.module.css";
import { Steps } from "@/components/ui/Steps";
import { getMe, serverFetch } from "@/lib/server";
import type { EmailStatus } from "@/lib/types";
import { CodeForm } from "./CodeForm";

export const metadata: Metadata = { title: "Kode verifikasi" };

/** Prototype "signup", last step: 6-digit code, now sent by email instead of WhatsApp. */
export default async function VerifyEmailPage() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.user.email_verified || me.user.role === "admin") redirect(me.home);
  if (me.umkm && me.umkm.verification === "none") redirect("/register/data-usaha");
  const { data: status } = await serverFetch<EmailStatus>("/api/auth/email/status");
  if (!status) redirect("/login");

  const isUmkm = me.user.role === "umkm";
  return (
    <AuthShell>
      <div className={f.steps}>
        <Steps steps={isUmkm ? ["Akun", "Data usaha", "Kode verifikasi"] : ["Akun", "Kode verifikasi", "Profil relawan"]} current={isUmkm ? 2 : 1} />
      </div>
      <CodeForm initial={status} next={isUmkm ? "/umkm/terkirim" : "/relawan/onboarding"} />
    </AuthShell>
  );
}
