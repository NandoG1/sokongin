import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import f from "@/components/auth/authForm.module.css";
import { FormAlert } from "@/components/forms/Fields";
import { serverFetch } from "@/lib/server";
import { ResetForm } from "./ResetForm";

// The token is in the URL: never send it to other sites in the Referer header.
export const metadata: Metadata = { title: "Atur ulang kata sandi", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const check = token
    ? (await serverFetch<{ valid: boolean; email: string | null }>(`/api/auth/password/reset?token=${encodeURIComponent(token)}`)).data
    : null;

  return (
    <AuthShell>
      <div className={f.head}>
        <h1 className={f.title}>Buat kata sandi baru</h1>
        {check?.valid ? <p className={f.sub}>Untuk akun {check.email}. Setelah diganti, semua perangkat yang sedang masuk akan dikeluarkan.</p> : null}
      </div>
      {token && check?.valid ? (
        <ResetForm token={token} />
      ) : (
        <div className={f.form}>
          <FormAlert>Tautan ini sudah tidak berlaku. Tautan hanya bisa dipakai sekali dan berlaku 30 menit.</FormAlert>
          <p className={f.switch}>
            <Link href="/lupa-kata-sandi" className={f.link}>
              Minta tautan baru
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
