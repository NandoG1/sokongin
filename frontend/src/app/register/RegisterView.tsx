"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import f from "@/components/auth/authForm.module.css";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";
import { Checkbox, ChoiceCards, Field, FormAlert, PasswordInput, Row2, TextInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { Steps } from "@/components/ui/Steps";
import { api, ApiError } from "@/lib/api";
import type { Me } from "@/lib/types";

type Role = "umkm" | "volunteer";
type Errors = Partial<Record<"full_name" | "email" | "password" | "accept_terms" | "form", string>>;

export function RegisterView({
  initialRole,
  googleEnabled,
  notice,
}: {
  initialRole: Role;
  googleEnabled: boolean;
  notice: string | null;
}) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const isUmkm = role === "umkm";

  function pickRole(r: string) {
    setRole(r as Role);
    // keep the URL shareable (/register?role=relawan) without a navigation
    window.history.replaceState(null, "", `/register?role=${r === "volunteer" ? "relawan" : "umkm"}`);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (fullName.trim().length < 2) next.full_name = isUmkm ? "Tulis nama lengkap sesuai KTP." : "Tulis nama lengkap Anda.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Format email belum benar, contoh: nama@email.com";
    if (password.length < 8) next.password = `Kata sandi minimal 8 karakter (sekarang ${password.length}).`;
    if (!terms) next.accept_terms = "Centang persetujuan ini untuk melanjutkan.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const me = await api<Me>("/api/auth/register", {
        body: { role, full_name: fullName, email, password, accept_terms: terms },
      });
      router.push(me.home);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.field && err.field in { full_name: 1, email: 1, password: 1, accept_terms: 1 }) {
        setErrors({ [err.field]: err.message });
      } else {
        setErrors({ form: err instanceof ApiError ? err.message : "Gagal membuat akun. Coba lagi." });
      }
      setBusy(false);
    }
  }

  return (
    <AuthShell size="lg">
      <div className={f.steps}>
        <Steps steps={isUmkm ? ["Akun", "Data usaha", "Kode verifikasi"] : ["Akun", "Kode verifikasi", "Profil relawan"]} current={0} />
      </div>

      <div className={f.head}>
        <h1 className={f.title}>Buat akun Sokongin</h1>
        <p className={f.sub}>Gratis. Pilih dulu Anda bergabung sebagai apa.</p>
      </div>

      <form className={f.form} onSubmit={submit} noValidate>
        {notice ? <FormAlert tone="warn">{notice}</FormAlert> : null}

        <ChoiceCards
          name="role"
          label="Saya bergabung sebagai"
          value={role}
          onChange={pickRole}
          options={[
            { value: "umkm", title: "Pemilik usaha (UMKM)", sub: "Saya butuh bantuan teknologi", icon: "store" },
            { value: "volunteer", title: "Relawan teknologi", sub: "Saya ingin membantu", icon: "laptop", tone: "terracotta" },
          ]}
        />

        <GoogleButton href={`/api/auth/google/start?intent=register&role=${role}`} enabled={googleEnabled} />
        <OrDivider />

        <Field
          label={isUmkm ? "Nama lengkap (sesuai KTP)" : "Nama lengkap"}
          htmlFor="su-name"
          error={errors.full_name}
          hint={isUmkm ? "Tim kami mencocokkan nama ini dengan foto KTP Anda." : undefined}
        >
          <TextInput
            id="su-name"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            invalid={!!errors.full_name}
          />
        </Field>
        <Row2>
          <Field
            label="Email"
            htmlFor="su-email"
            error={errors.email}
            hint="Dipakai untuk masuk ke akun Anda."
          >
            <TextInput
              id="su-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              invalid={!!errors.email}
            />
          </Field>
          <Field label="Kata sandi" htmlFor="su-pw" error={errors.password} hint="Minimal 8 karakter">
            <PasswordInput
              id="su-pw"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              invalid={!!errors.password}
            />
          </Field>
        </Row2>

        <div>
          <Checkbox checked={terms} onChange={setTerms} invalid={!!errors.accept_terms}>
            Saya setuju dengan{" "}
            <Link href="/syarat" className={f.link}>
              Syarat
            </Link>{" "}
            &{" "}
            <Link href="/privasi" className={f.link}>
              Kebijakan Privasi
            </Link>
          </Checkbox>
          {errors.accept_terms ? (
            <p className={f.footnote} style={{ color: "var(--danger)", textAlign: "left", marginTop: 8, fontWeight: 600 }} role="alert">
              {errors.accept_terms}
            </p>
          ) : null}
        </div>

        <FormAlert>{errors.form}</FormAlert>
        <Button type="submit" size="lg" block arrow loading={busy}>
          {isUmkm ? "Lanjut: data usaha" : "Buat akun relawan"}
        </Button>
        <p className={f.switch}>
          Sudah punya akun?{" "}
          <Link href="/login" className={f.link}>
            Masuk
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
