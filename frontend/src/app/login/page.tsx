import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { GOOGLE_NOTICES } from "@/components/auth/notices";
import { getMe, getMeta } from "@/lib/server";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ google?: string; reset?: string }> }) {
  const me = await getMe();
  if (me) redirect(me.home);
  const [{ google, reset }, meta] = await Promise.all([searchParams, getMeta()]);

  return (
    <AuthShell>
      <LoginForm
        googleEnabled={meta.google_enabled}
        notice={google ? (GOOGLE_NOTICES[google] ?? null) : null}
        info={reset ? "Kata sandi sudah diganti. Silakan masuk dengan kata sandi baru." : null}
      />
    </AuthShell>
  );
}
