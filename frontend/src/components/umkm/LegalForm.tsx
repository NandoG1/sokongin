"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import f from "@/components/auth/authForm.module.css";
import { Checkbox, DigitInput, Field, FormAlert, KtpDrop, TextInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { api, ApiError } from "@/lib/api";
import type { Me } from "@/lib/types";

type Errors = Partial<Record<"business_name" | "owner_name" | "nik" | "nib" | "ktp" | "consent" | "form", string>>;

/** NIK/NIB + KTP photo (prototype "legalForm"). Used for registration step 2 and for
 * resubmitting after a rejection. */
export function LegalForm({
  mode,
  initial,
  askOwnerName,
  ownerNameDefault,
}: {
  mode: "register" | "resubmit";
  initial?: { business_name: string; nik: string; nib: string; ktp_name: string | null };
  /** Google sign-ups never typed their KTP name, so ask for it here. */
  askOwnerName: boolean;
  ownerNameDefault: string;
}) {
  const router = useRouter();
  const [businessName, setBusinessName] = useState(initial?.business_name ?? "");
  const [ownerName, setOwnerName] = useState(ownerNameDefault);
  const [nik, setNik] = useState(initial?.nik ?? "");
  const [nib, setNib] = useState(initial?.nib ?? "");
  const [ktp, setKtp] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const setErr = (k: keyof Errors, v: string | null) => setErrors((e) => ({ ...e, [k]: v ?? undefined }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (businessName.trim().length < 2) next.business_name = "Tulis nama usaha Anda.";
    if (askOwnerName && ownerName.trim().length < 2) next.owner_name = "Tulis nama pemilik sesuai KTP.";
    if (nik.length !== 16) next.nik = `NIK harus 16 digit angka (sekarang ${nik.length}).`;
    if (nib.length !== 13) next.nib = `NIB harus 13 digit angka (sekarang ${nib.length}).`;
    if (!ktp && !initial?.ktp_name) next.ktp = "Unggah foto KTP untuk verifikasi.";
    if (!consent) next.consent = "Centang pernyataan ini untuk melanjutkan.";
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`lg-${Object.keys(next)[0]}`)?.focus();
      return;
    }

    const body = new FormData();
    body.set("business_name", businessName);
    body.set("nik", nik);
    body.set("nib", nib);
    body.set("consent", "true");
    if (askOwnerName) body.set("owner_name", ownerName);
    if (ktp) body.set("ktp", ktp);

    setBusy(true);
    try {
      await api("/api/umkm/verification", { body });
      if (mode === "register") {
        // Email/password sign-ups still need the email code (prototype step 3); Google ones do not.
        const me = await api<Me>("/api/auth/me");
        router.push(me.user.email_verified ? "/umkm/terkirim" : "/register/verifikasi");
      } else {
        router.push("/umkm/status?dikirim=1");
      }
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
      else setErrors({ form: err instanceof ApiError ? err.message : "Gagal mengirim data. Coba lagi." });
      setBusy(false);
    }
  }

  return (
    <form className={f.form} onSubmit={submit} noValidate>
      <p className={f.privacy}>
        <Icon name="shield" size={18} />
        <span>
          Kami memeriksa data ini agar relawan yakin bekerja dengan usaha yang nyata. Hanya tim verifikasi Sokongin yang
          bisa melihatnya. NIK dan NIB tidak pernah ditampilkan ke relawan.
        </span>
      </p>

      <Field label="Nama usaha" htmlFor="lg-business_name" hint="Sesuai yang tercatat di NIB" error={errors.business_name}>
        <TextInput
          id="lg-business_name"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          invalid={!!errors.business_name}
          autoComplete="organization"
        />
      </Field>

      {askOwnerName ? (
        <Field
          label="Nama pemilik (sesuai KTP)"
          htmlFor="lg-owner_name"
          hint="Nama dari akun Google Anda. Ubah kalau berbeda dengan KTP."
          error={errors.owner_name}
        >
          <TextInput id="lg-owner_name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} invalid={!!errors.owner_name} />
        </Field>
      ) : null}

      <Field
        label="NIK pemilik"
        htmlFor="lg-nik"
        hint="Nomor Induk Kependudukan, 16 digit, ada di KTP Anda."
        error={errors.nik}
      >
        <DigitInput id="lg-nik" length={16} value={nik} onChange={(v) => { setNik(v); setErr("nik", null); }} invalid={!!errors.nik} />
      </Field>

      <Field
        label="NIB (Nomor Induk Berusaha)"
        htmlFor="lg-nib"
        hint={
          <>
            Nomor 13 digit dari OSS (oss.go.id). Belum punya? Pembuatan NIB untuk usaha mikro gratis di{" "}
            <a href="https://oss.go.id" target="_blank" rel="noreferrer" className={f.link}>
              OSS
            </a>
            .
          </>
        }
        error={errors.nib}
      >
        <DigitInput id="lg-nib" length={13} value={nib} onChange={(v) => { setNib(v); setErr("nib", null); }} invalid={!!errors.nib} />
      </Field>

      <Field
        label="Foto KTP"
        htmlFor="lg-ktp"
        error={errors.ktp}
        hint={mode === "resubmit" && initial?.ktp_name ? "Biarkan kalau foto sebelumnya sudah jelas, atau ganti dengan yang baru." : undefined}
      >
        <KtpDrop
          id="lg-ktp"
          file={ktp}
          onFile={(file) => { setKtp(file); setErr("ktp", null); }}
          existingName={initial?.ktp_name}
          invalid={!!errors.ktp}
          onError={(m) => setErr("ktp", m)}
        />
      </Field>

      <div>
        <Checkbox id="lg-consent" checked={consent} onChange={(v) => { setConsent(v); setErr("consent", null); }} invalid={!!errors.consent}>
          Saya menyatakan data ini benar dan setuju diperiksa oleh tim Sokongin.
        </Checkbox>
        {errors.consent ? (
          <p className={f.footnote} style={{ color: "var(--danger)", textAlign: "left", marginTop: 8, fontWeight: 600 }} role="alert">
            {errors.consent}
          </p>
        ) : null}
      </div>

      <FormAlert>{errors.form}</FormAlert>
      <Button type="submit" size="lg" block arrow loading={busy}>
        {mode === "register" ? "Kirim untuk diverifikasi" : "Kirim ulang untuk diverifikasi"}
      </Button>
    </form>
  );
}
