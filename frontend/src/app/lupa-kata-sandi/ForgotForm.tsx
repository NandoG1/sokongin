"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import f from "@/components/auth/authForm.module.css";
import { Field, FormAlert, TextInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Tulis email yang Anda pakai saat mendaftar.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const out = await api<{ message: string }>("/api/auth/password/forgot", { body: { email } });
      setSent(out.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mengirim. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className={f.head}>
        <h1 className={f.title}>Lupa kata sandi</h1>
        <p className={f.sub}>Tulis email akun Anda. Kami kirim tautan untuk membuat kata sandi baru, berlaku 30 menit.</p>
      </div>
      {sent ? (
        <div className={f.form}>
          <FormAlert tone="info">{sent}</FormAlert>
          <p className={f.switch}>
            <Link href="/login" className={f.link}>
              Kembali ke halaman masuk
            </Link>
          </p>
        </div>
      ) : (
        <form className={f.form} onSubmit={submit} noValidate>
          <Field label="Email" htmlFor="fp-email" error={error}>
            <TextInput
              id="fp-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              invalid={!!error}
            />
          </Field>
          <Button type="submit" size="lg" block loading={busy}>
            Kirim tautan
          </Button>
          <p className={f.switch}>
            Ingat kata sandinya?{" "}
            <Link href="/login" className={f.link}>
              Masuk
            </Link>
          </p>
        </form>
      )}
    </>
  );
}
