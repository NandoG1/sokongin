"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import f from "@/components/auth/authForm.module.css";
import { Field, FormAlert, PasswordInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [errors, setErrors] = useState<{ password?: string; repeat?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (password.length < 8) next.password = "Kata sandi minimal 8 karakter.";
    if (repeat !== password) next.repeat = "Kata sandi tidak sama.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await api("/api/auth/password/reset", { body: { token, password } });
      router.replace("/login?reset=1");
    } catch (err) {
      setErrors({ form: err instanceof ApiError ? err.message : "Gagal menyimpan. Coba lagi." });
      setBusy(false);
    }
  }

  return (
    <form className={f.form} onSubmit={submit} noValidate>
      <Field label="Kata sandi baru" htmlFor="rp-pw" hint="Minimal 8 karakter" error={errors.password}>
        <PasswordInput id="rp-pw" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!errors.password} />
      </Field>
      <Field label="Ulangi kata sandi" htmlFor="rp-pw2" error={errors.repeat}>
        <PasswordInput id="rp-pw2" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} invalid={!!errors.repeat} />
      </Field>
      <FormAlert>{errors.form}</FormAlert>
      <Button type="submit" size="lg" block loading={busy}>
        Simpan kata sandi
      </Button>
    </form>
  );
}
