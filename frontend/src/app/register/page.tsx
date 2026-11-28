import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GOOGLE_NOTICES } from "@/components/auth/notices";
import { getMe, getMeta } from "@/lib/server";
import { RegisterView } from "./RegisterView";

export const metadata: Metadata = { title: "Daftar akun" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; google?: string }>;
}) {
  const me = await getMe();
  if (me) redirect(me.home);
  const [{ role, google }, meta] = await Promise.all([searchParams, getMeta()]);

  return (
    <RegisterView
      // Landing links use ?role=umkm and ?role=relawan.
      initialRole={role === "relawan" || role === "volunteer" ? "volunteer" : "umkm"}
      googleEnabled={meta.google_enabled}
      notice={google ? (GOOGLE_NOTICES[google] ?? null) : null}
    />
  );
}
