"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import f from "@/components/auth/authForm.module.css";
import { Field, FormAlert, TextInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import type { EmailStatus } from "@/lib/types";
import s from "./code.module.css";

const LEN = 6;

export function CodeForm({ initial, next }: { initial: EmailStatus; next: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(initial);
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const [wait, setWait] = useState(initial.resend_in);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "verify" | "resend" | "email">(null);
  const [editing, setEditing] = useState(false);
  const [newEmail, setNewEmail] = useState(initial.email);
  const [emailError, setEmailError] = useState<string | null>(null);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    boxes.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const code = digits.join("");

  async function verify(value = code) {
    if (value.length !== LEN) {
      setError("Masukkan keenam digit kode.");
      return;
    }
    setBusy("verify");
    setError(null);
    try {
      await api("/api/auth/email/verify", { body: { code: value } });
      router.replace(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memverifikasi. Coba lagi.");
      setDigits(Array(LEN).fill(""));
      boxes.current[0]?.focus();
      setBusy(null);
    }
  }

  function setAt(i: number, v: string) {
    const d = v.replace(/\D/g, "");
    if (!d) {
      setDigits((prev) => prev.map((x, j) => (j === i ? "" : x)));
      return;
    }
    // Typing several digits into one box (e.g. autofill) spreads them forward.
    const nextDigits = [...digits];
    let j = i;
    for (const ch of d) {
      if (j >= LEN) break;
      nextDigits[j++] = ch;
    }
    setDigits(nextDigits);
    setError(null);
    if (j < LEN) boxes.current[j]?.focus();
    else {
      boxes.current[LEN - 1]?.blur();
      if (nextDigits.join("").length === LEN) verify(nextDigits.join(""));
    }
  }

  function onKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < LEN - 1) boxes.current[i + 1]?.focus();
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const d = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LEN);
    if (!d) return;
    e.preventDefault();
    setAt(0, d);
  }

  async function resend() {
    setBusy("resend");
    setError(null);
    setInfo(null);
    try {
      const st = await api<EmailStatus>("/api/auth/email/send", { method: "POST" });
      setStatus(st);
      setWait(st.resend_in);
      setDigits(Array(LEN).fill(""));
      setInfo("Kode baru sudah dikirim. Kode sebelumnya tidak berlaku lagi.");
      boxes.current[0]?.focus();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mengirim ulang kode.");
    } finally {
      setBusy(null);
    }
  }

  async function changeEmail(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(newEmail.trim())) {
      setEmailError("Format email belum benar, contoh: nama@email.com");
      return;
    }
    setBusy("email");
    setEmailError(null);
    try {
      const st = await api<EmailStatus>("/api/auth/email", { method: "PUT", body: { email: newEmail } });
      setStatus(st);
      setWait(st.resend_in);
      setEditing(false);
      setDigits(Array(LEN).fill(""));
      setInfo(`Kode baru dikirim ke ${st.email}.`);
      router.refresh();
    } catch (err) {
      setEmailError(err instanceof ApiError ? err.message : "Gagal mengubah email.");
    } finally {
      setBusy(null);
    }
  }

  const mm = Math.floor(wait / 60);
  const ss = String(wait % 60).padStart(2, "0");

  return (
    <>
      <div className={f.head}>
        <h1 className={f.title}>Masukkan 6 digit kode</h1>
        {editing ? null : (
          <p className={f.sub}>
            Dikirim ke <b className={s.email}>{status.email}</b> ·{" "}
            <button type="button" className={s.linkBtn} onClick={() => setEditing(true)}>
              Ubah
            </button>
          </p>
        )}
      </div>

      {editing ? (
        <form className={f.form} onSubmit={changeEmail} noValidate>
          <Field label="Email yang benar" htmlFor="ce-email" error={emailError} hint="Kami kirim kode baru ke alamat ini.">
            <TextInput id="ce-email" type="email" inputMode="email" autoComplete="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} invalid={!!emailError} />
          </Field>
          <div className={s.row}>
            <Button variant="ghost" onClick={() => { setEditing(false); setNewEmail(status.email); setEmailError(null); }} disabled={busy === "email"}>
              Batal
            </Button>
            <Button type="submit" loading={busy === "email"}>
              Kirim kode ke email ini
            </Button>
          </div>
        </form>
      ) : (
        <form
          className={f.form}
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
          noValidate
        >
          {status.dev_mode ? (
            <FormAlert tone="warn">
              Mode pengembangan: server belum diatur untuk mengirim email. Kodenya ada di terminal backend (cari &ldquo;DEV EMAIL&rdquo;).
            </FormAlert>
          ) : null}

          <div className={s.otp} role="group" aria-label="Kode verifikasi 6 digit">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  boxes.current[i] = el;
                }}
                className={s.box}
                data-invalid={error ? true : undefined}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                maxLength={LEN}
                placeholder="•"
                value={d}
                aria-label={`Digit ${i + 1}`}
                onChange={(e) => setAt(i, e.target.value)}
                onKeyDown={(e) => onKey(i, e)}
                onPaste={onPaste}
                onFocus={(e) => e.target.select()}
                disabled={busy === "verify"}
              />
            ))}
          </div>

          <FormAlert>{error}</FormAlert>
          {info && !error ? <FormAlert tone="info">{info}</FormAlert> : null}

          <p className={s.resend}>
            {wait > 0 ? (
              <>
                Kirim ulang kode dalam{" "}
                <span className={s.timer}>
                  {mm}:{ss}
                </span>
              </>
            ) : (
              <>
                Belum menerima kode? Cek folder spam, atau{" "}
                <button type="button" className={s.linkBtn} onClick={resend} disabled={busy === "resend"}>
                  {busy === "resend" ? "mengirim…" : "kirim ulang kode"}
                </button>
              </>
            )}
          </p>

          <Button type="submit" size="lg" block loading={busy === "verify"}>
            Verifikasi
          </Button>
          <p className={f.footnote}>
            Kode berlaku {status.code_minutes} menit. Jangan berikan kode ini kepada siapa pun. Salah akun?{" "}
            <button
              type="button"
              className={s.linkBtn}
              onClick={async () => {
                await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
                router.replace("/login");
                router.refresh();
              }}
            >
              Keluar
            </button>
          </p>
        </form>
      )}
    </>
  );
}
