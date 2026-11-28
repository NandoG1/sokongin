"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Card } from "@/components/app/ui";
import { ChoiceCards, Field, FormAlert, Row2, Select, TextArea } from "@/components/forms/Fields";
import s from "@/components/match/match.module.css";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import type { Meta, Project } from "@/lib/types";

const EXAMPLES = [
  "Pelanggan terus menanyakan daftar harga.",
  "Saya lupa siapa yang sudah bayar.",
  "Ingin lebih banyak pembeli dari Instagram.",
];

type Errors = Partial<Record<"about" | "needs" | "form", string>>;

export function RequestForm({ meta, about: initialAbout, disabled }: { meta: Meta; about: string; disabled: boolean }) {
  const router = useRouter();
  const [about, setAbout] = useState(initialAbout);
  const [needs, setNeeds] = useState("");
  const [projectType, setProjectType] = useState("one_off");
  const [team, setTeam] = useState(1);
  const [mode, setMode] = useState("remote");
  const [start, setStart] = useState("within_2_weeks");
  const [duration, setDuration] = useState("4_weeks");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (about.trim().length < 10) next.about = "Ceritakan sedikit tentang usaha Anda, minimal satu kalimat.";
    if (needs.trim().length < 15) next.needs = "Tulis apa yang ingin Anda ubah, minimal satu kalimat.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const p = await api<Project>("/api/umkm/projects", {
        body: { about, needs, project_type: projectType, team_size: team, work_mode: mode, start_pref: start, duration },
      });
      router.push(`/umkm/proyek/${p.id}`);
    } catch (err) {
      if (err instanceof ApiError && (err.field === "about" || err.field === "needs")) setErrors({ [err.field]: err.message });
      else setErrors({ form: err instanceof ApiError ? err.message : "Gagal mengirim. Coba lagi." });
      setBusy(false);
    }
  }

  return (
    <Card pad="lg">
      <form onSubmit={submit} noValidate style={{ display: "grid", gap: 20 }}>
        <Field label="Tentang usaha Anda" htmlFor="rq-about" hint="Diambil dari profil usaha. Ubah kalau perlu." error={errors.about}>
          <TextArea id="rq-about" rows={3} maxLength={1500} value={about} onChange={(e) => setAbout(e.target.value)} invalid={!!errors.about} />
        </Field>
        <Field label="Apa yang ingin diubah?" htmlFor="rq-needs" hint="Tulis dengan bahasa Anda sendiri. Tidak perlu istilah teknis." error={errors.needs}>
          <TextArea
            id="rq-needs"
            rows={5}
            maxLength={2000}
            placeholder="Contoh: Pembeli bisa lihat produk dan pesan sendiri. Saya tidak mau salah catat pesanan lagi. Stok bahan baku sering tiba-tiba habis."
            value={needs}
            onChange={(e) => setNeeds(e.target.value)}
            invalid={!!errors.needs}
          />
        </Field>
        <div className={s.pills} aria-label="Contoh masalah">
          <span className={s.small}>Contoh:</span>
          {EXAMPLES.map((x) => (
            <button
              key={x}
              type="button"
              className={s.linkBtn}
              style={{ fontWeight: 600 }}
              onClick={() => setNeeds((v) => (v.trim() ? `${v.trim()} ${x}` : x))}
            >
              {x}
            </button>
          ))}
        </div>

        <Field label="Bantuan seperti apa?" group>
          <ChoiceCards
            name="rq-type"
            label="Jenis bantuan"
            value={projectType}
            onChange={setProjectType}
            options={[
              { value: "one_off", title: "Sekali pasang", sub: "Relawan membuat, mengajari Anda, lalu selesai", icon: "zap" },
              { value: "long_term", title: "Bantuan berkelanjutan", sub: "Pendampingan selama beberapa bulan", icon: "refresh" },
            ]}
          />
        </Field>

        <Row2>
          <Field label="Berapa relawan?" group hint="Tidak yakin? Biarkan 1, kami beri tahu kalau perlu lebih.">
            <span className={s.stepper}>
              <button type="button" onClick={() => setTeam((t) => Math.max(1, t - 1))} disabled={team <= 1} aria-label="Kurangi">
                −
              </button>
              <span aria-live="polite">{team}</span>
              <button type="button" onClick={() => setTeam((t) => Math.min(5, t + 1))} disabled={team >= 5} aria-label="Tambah">
                +
              </button>
            </span>
          </Field>
          <Field label="Cara kerja" htmlFor="rq-mode">
            <Select id="rq-mode" options={meta.work_modes} value={mode} onChange={(e) => setMode(e.target.value)} />
          </Field>
        </Row2>
        <Row2>
          <Field label="Kapan bisa mulai?" htmlFor="rq-start">
            <Select id="rq-start" options={meta.start_prefs} value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="Berapa lama?" htmlFor="rq-dur">
            <Select id="rq-dur" options={meta.durations} value={duration} onChange={(e) => setDuration(e.target.value)} />
          </Field>
        </Row2>

        <FormAlert>{errors.form}</FormAlert>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Button type="submit" size="lg" icon="zap" loading={busy} disabled={disabled}>
            Lanjut: biar AI membaca
          </Button>
        </div>
      </form>
    </Card>
  );
}
