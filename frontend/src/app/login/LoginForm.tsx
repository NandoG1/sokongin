"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";
import f from "@/components/auth/authForm.module.css";
import { Checkbox, Field, FormAlert, PasswordInput, TextInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import type { Me } from "@/lib/types";

export function LoginForm({ googleEnabled, notice, info }: { googleEnabled: boolean; notice: string | null; info?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Tulis email yang Anda pakai saat mendaftar.";
    if (!password) next.password = "Tulis kata sandi Anda.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const me = await api<Me>("/api/auth/login", { body: { email, password, remember } });
      router.replace(me.home);
      router.refresh();
    } catch (err) {
      setErrors({ form: err instanceof ApiError ? err.message : "Gagal masuk. Coba lagi." });
      setBusy(false);
    }
  }

  return (
    <>
      <div className={f.head}>
        <h1 className={f.title}>Masuk ke Sokongin</h1>
        <p className={f.sub}>Untuk pemilik usaha, relawan, dan tim verifikasi.</p>
      </div>

      <form className={f.form} onSubmit={submit} noValidate>
        {info ? <FormAlert tone="info">{info}</FormAlert> : null}
        {notice ? <FormAlert tone="warn">{notice}</FormAlert> : null}
        <GoogleButton
          href={`/api/auth/google/start?intent=login&remember=${remember ? "true" : "false"}`}
          enabled={googleEnabled}
          label="Masuk dengan Google"
        />
        <OrDivider />

        <Field label="Email" htmlFor="li-email" error={errors.email}>
          <TextInput
            id="li-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            invalid={!!errors.email}
          />
        </Field>
        <Field label="Kata sandi" htmlFor="li-pw" error={errors.password}>
          <PasswordInput
            id="li-pw"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            invalid={!!errors.password}
          />
        </Field>

        <div className={f.between}>
          <Checkbox checked={remember} onChange={setRemember}>
            Biarkan saya tetap masuk
          </Checkbox>
          <Link href="/lupa-kata-sandi" className={f.smallLink}>
            Lupa kata sandi?
          </Link>
        </div>

        <FormAlert>{errors.form}</FormAlert>
        <Button type="submit" size="lg" block loading={busy}>
          Masuk
        </Button>
        <p className={f.switch}>
          Belum punya akun?{" "}
          <Link href="/register" className={f.link}>
            Daftar gratis
          </Link>
        </p>
      </form>
    </>
  );
}
