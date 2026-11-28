"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { KeyValue } from "@/components/app/ui";
import { ChipGroup, Field, FormAlert, Row2, Segmented, Select, TextInput } from "@/components/forms/Fields";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Steps } from "@/components/ui/Steps";
import { api, ApiError } from "@/lib/api";
import { labelOf } from "@/lib/format";
import type { Item, ItemType, Meta, Onboarding } from "@/lib/types";
import { CvImport } from "./CvImport";
import { ItemsEditor } from "./ItemsEditor";
import s from "./onboarding.module.css";

const STEPS = ["Dasar", "Pengalaman", "Portofolio", "Keahlian", "Tujuan", "Tinjau"];
const CITIES = ["Bandung", "Bekasi", "Bogor", "Depok", "Jakarta", "Malang", "Medan", "Makassar", "Semarang", "Solo", "Surabaya", "Tangerang", "Yogyakarta", "Denpasar"];
const SCALE = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }));

type Motives = Onboarding["goals"]["motives"];

const monthYear = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric" }).format(new Date(iso)) : null;

/** Prototype "v-onboard" (6 steps). Each "Lanjut" saves that step to the database. */
export function OnboardingWizard({ initial, meta, startStep }: { initial: Onboarding; meta: Meta; startStep?: number }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [step, setStep] = useState(startStep ?? (initial.completed ? 0 : Math.min(initial.step, 5)));
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});

  // local, editable copies of the simple sections
  const [basics, setBasics] = useState({
    city: initial.basics.city ?? "",
    languages: initial.basics.languages.length ? initial.basics.languages : ["id"],
    hours_per_week: initial.basics.hours_per_week ? String(initial.basics.hours_per_week) : "",
    work_mode: initial.basics.work_mode,
    available_from: initial.basics.available_from ?? "",
    available_until: initial.basics.available_until ?? "",
  });
  const [skills, setSkills] = useState<string[]>(initial.skills);
  const [skillQuery, setSkillQuery] = useState("");
  const [goals, setGoals] = useState({
    target_role: initial.goals.target_role ?? "",
    skills_to_learn: initial.goals.skills_to_learn,
    domains_of_interest: initial.goals.domains_of_interest,
    motives: initial.goals.motives as Motives,
  });

  const go = (n: number) => {
    setStep(n);
    setErrors({});
    setFormError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function call(path: string, body?: unknown, method = "PUT") {
    const res = await api<Onboarding>(path, { method, body: body as Record<string, unknown> });
    setData(res);
    return res;
  }

  async function guarded(fn: () => Promise<void>) {
    setBusy(true);
    setFormError(null);
    try {
      await fn();
    } catch (err) {
      if (err instanceof ApiError && err.field && !err.field.startsWith("step:")) setErrors({ [err.field]: err.message });
      else setFormError(err instanceof ApiError ? err.message : "Gagal menyimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  /* ----------------------------------------------------------- step savers */

  const saveBasics = () =>
    guarded(async () => {
      const e: Record<string, string> = {};
      const hours = Number(basics.hours_per_week);
      if (basics.city.trim().length < 2) e.city = "Kota wajib diisi.";
      if (!basics.languages.length) e.languages = "Pilih minimal satu bahasa.";
      if (!hours || hours < 1 || hours > 60) e.hours_per_week = "Isi jam per minggu antara 1 dan 60.";
      if (!basics.work_mode) e.work_mode = "Pilih cara kerja.";
      if (basics.available_from && basics.available_until && basics.available_until < basics.available_from)
        e.available_until = "Tanggal selesai harus setelah tanggal mulai.";
      setErrors(e);
      if (Object.keys(e).length) return;
      await call("/api/volunteer/basics?next_step=1", {
        ...basics,
        hours_per_week: hours,
        available_from: basics.available_from || null,
        available_until: basics.available_until || null,
      });
      go(1);
    });

  const saveItems = (type: ItemType) => async (items: Item[]) => {
    try {
      await call(`/api/volunteer/items/${type}`, { items });
    } catch (err) {
      throw new Error(err instanceof ApiError ? err.message : "Gagal menyimpan.");
    }
  };

  const nextFromItems = (types: ItemType[], next: number) =>
    guarded(async () => {
      if (types.some((t) => dirty[t])) {
        setFormError("Ada isian yang belum ditambahkan. Tekan \"Tambahkan\" atau \"Batal\" dulu.");
        return;
      }
      await call(`/api/volunteer/items/${types[0]}?next_step=${next}`, { items: data.items[types[0]] });
      go(next);
    });

  const saveSkills = () =>
    guarded(async () => {
      await call("/api/volunteer/skills?next_step=4", { skill_ids: skills });
      go(4);
    });

  const saveGoals = () =>
    guarded(async () => {
      const e: Record<string, string> = {};
      if (!goals.target_role) e.target_role = "Pilih peran yang Anda tuju.";
      if (!goals.domains_of_interest.length) e.domains_of_interest = "Pilih minimal satu jenis usaha.";
      if (Object.values(goals.motives).some((m) => !m)) e.motives = "Jawab keempat pertanyaan motivasi.";
      setErrors(e);
      if (Object.keys(e).length) return;
      await call("/api/volunteer/goals?next_step=5", goals);
      go(5);
    });

  const finish = () =>
    guarded(async () => {
      try {
        await api("/api/volunteer/onboarding/complete", { method: "POST" });
      } catch (err) {
        if (err instanceof ApiError && err.field?.startsWith("step:")) {
          setFormError(err.message);
          return;
        }
        throw err;
      }
      if (meta.ai_enabled) {
        // Prototype: "Analisis profil saya" -> v-analyze -> v-confirm.
        await api("/api/volunteer/analysis", { method: "POST" });
        router.push("/relawan/analisis");
      } else {
        router.push("/relawan?selesai=1");
      }
      router.refresh();
    });

  /* ----------------------------------------------------------- review data */

  const evidenceCount = data.items.experience.length + data.items.portfolio.length;
  const review = useMemo(() => {
    const b = data.basics;
    const avail = b.hours_per_week
      ? [
          `${b.hours_per_week} jam/minggu`,
          labelOf(meta.work_modes, b.work_mode)?.toLowerCase(),
          b.available_from ? `${monthYear(b.available_from)}${b.available_until ? `–${monthYear(b.available_until)}` : " dst."}` : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : null;
    return { avail };
  }, [data.basics, meta.work_modes]);

  const nav = (onNext: () => void, nextLabel: string, opts: { back?: number; skip?: boolean; finish?: boolean } = {}) => (
    <>
      <FormAlert>{formError}</FormAlert>
      <div className={s.nav}>
        {opts.back != null ? (
          <Button variant="ghost" icon="arrowLeft" onClick={() => go(opts.back!)} disabled={busy}>
            Kembali
          </Button>
        ) : opts.skip ? (
          <ButtonLink href="/relawan" variant="ghost">
            Lewati dulu
          </ButtonLink>
        ) : (
          <span />
        )}
        <Button onClick={onNext} loading={busy} arrow={!opts.finish} icon={opts.finish ? (meta.ai_enabled ? "zap" : "check") : undefined} size={opts.finish ? "lg" : "md"}>
          {nextLabel}
        </Button>
      </div>
    </>
  );

  /* ----------------------------------------------------------- steps */

  let body;
  if (step === 0) {
    body = (
      <>
        <div className={s.stepHead}>
          <h2>Dasar & ketersediaan</h2>
          <p>Ketersediaan kami tanya duluan karena ini syarat utama pencocokan.</p>
        </div>
        <Row2>
          <Field label="Kota" htmlFor="vo-city" error={errors.city}>
            <TextInput id="vo-city" list="vo-cities" value={basics.city} onChange={(e) => setBasics({ ...basics, city: e.target.value })} invalid={!!errors.city} autoComplete="address-level2" />
            <datalist id="vo-cities">
              {CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Jam per minggu" htmlFor="vo-hours" error={errors.hours_per_week} hint="Perkiraan jujur lebih baik.">
            <TextInput
              id="vo-hours"
              type="number"
              inputMode="numeric"
              min={1}
              max={60}
              placeholder="10"
              value={basics.hours_per_week}
              onChange={(e) => setBasics({ ...basics, hours_per_week: e.target.value })}
              invalid={!!errors.hours_per_week}
            />
          </Field>
        </Row2>
        <Field group label="Bahasa" error={errors.languages}>
          <ChipGroup options={meta.languages} value={basics.languages} onChange={(v) => setBasics({ ...basics, languages: v })} invalid={!!errors.languages} />
        </Field>
        <Field group label="Cara kerja" error={errors.work_mode}>
          <Segmented label="Cara kerja" options={meta.work_modes} value={basics.work_mode} onChange={(v) => setBasics({ ...basics, work_mode: v })} />
        </Field>
        <Row2>
          <Field label="Tersedia mulai" htmlFor="vo-from" optional>
            <TextInput id="vo-from" type="date" value={basics.available_from} onChange={(e) => setBasics({ ...basics, available_from: e.target.value })} />
          </Field>
          <Field label="Sampai" htmlFor="vo-to" optional error={errors.available_until}>
            <TextInput
              id="vo-to"
              type="date"
              min={basics.available_from || undefined}
              value={basics.available_until}
              onChange={(e) => setBasics({ ...basics, available_until: e.target.value })}
              invalid={!!errors.available_until}
            />
          </Field>
        </Row2>
        {nav(saveBasics, "Lanjut: pengalaman", { skip: !initial.completed })}
      </>
    );
  } else if (step === 1) {
    body = (
      <>
        <div className={s.stepHeadRow}>
          <div className={s.stepHead}>
            <h2>Pengalaman</h2>
            <p>Tambahkan satu per satu. Setiap pengalaman jadi bukti keahlian Anda.</p>
          </div>
          <CvImport data={data} meta={meta} onDone={setData} />
        </div>
        <ItemsEditor
          type="experience"
          items={data.items.experience}
          meta={meta}
          onSave={saveItems("experience")}
          onDirtyChange={(d) => setDirty((x) => ({ ...x, experience: d }))}
        />
        {nav(() => nextFromItems(["experience"], 2), "Lanjut: portofolio", { back: 0 })}
      </>
    );
  } else if (step === 2) {
    body = (
      <>
        <div className={s.stepHead}>
          <h2>Portofolio & sertifikat</h2>
          <p>Proyek yang pernah Anda buat. Ini bukti paling kuat untuk UMKM.</p>
        </div>
        <h3 className={s.subhead}>Proyek</h3>
        <ItemsEditor
          type="portfolio"
          items={data.items.portfolio}
          meta={meta}
          onSave={saveItems("portfolio")}
          onDirtyChange={(d) => setDirty((x) => ({ ...x, portfolio: d }))}
        />
        <h3 className={s.subhead}>Sertifikat</h3>
        <ItemsEditor
          type="certificate"
          items={data.items.certificate}
          meta={meta}
          onSave={saveItems("certificate")}
          onDirtyChange={(d) => setDirty((x) => ({ ...x, certificate: d }))}
        />
        {nav(() => nextFromItems(["portfolio", "certificate"], 3), "Lanjut: keahlian", { back: 1 })}
      </>
    );
  } else if (step === 3) {
    const q = skillQuery.trim().toLowerCase();
    const suggestions = meta.skills.filter((sk) => !skills.includes(sk.value) && (!q || sk.label.toLowerCase().includes(q)));
    body = (
      <>
        <div className={s.stepHead}>
          <h2>Keahlian yang Anda kuasai</h2>
          <p>Pilih dari daftar keahlian bersama, supaya semua orang memakai nama yang sama.</p>
        </div>
        {skills.length ? (
          <div className={s.selected} aria-label="Keahlian dipilih">
            {skills.map((id) => (
              <button key={id} type="button" className={s.selectedChip} onClick={() => setSkills(skills.filter((x) => x !== id))} aria-label={`Hapus ${labelOf(meta.skills, id)}`}>
                {labelOf(meta.skills, id)}
                <Icon name="close" size={14} strokeWidth={2.6} />
              </button>
            ))}
          </div>
        ) : null}
        <Field label="Cari keahlian" htmlFor="vo-skill">
          <div className={s.search}>
            <Icon name="search" size={18} />
            <TextInput id="vo-skill" placeholder="Contoh: spreadsheet, desain, web" value={skillQuery} onChange={(e) => setSkillQuery(e.target.value)} autoComplete="off" />
          </div>
        </Field>
        <div className={s.suggest}>
          {suggestions.length ? (
            suggestions.map((sk) => (
              <button key={sk.value} type="button" className={s.suggestChip} onClick={() => setSkills([...skills, sk.value])} disabled={skills.length >= 30}>
                <Icon name="plus" size={14} strokeWidth={2.6} />
                {sk.label}
              </button>
            ))
          ) : (
            <p className={s.hintText}>Tidak ada keahlian yang cocok dengan &ldquo;{skillQuery}&rdquo; di daftar.</p>
          )}
        </div>
        <FormAlert tone="info">
          Keahlian yang Anda tulis sendiri dicatat sebagai &ldquo;diklaim&rdquo;. Bobotnya lebih kecil daripada keahlian yang
          terbukti dari pengalaman dan proyek Anda.
        </FormAlert>
        {nav(saveSkills, "Lanjut: tujuan", { back: 2 })}
      </>
    );
  } else if (step === 4) {
    body = (
      <>
        <div className={s.stepHead}>
          <h2>Ingin berkembang ke mana?</h2>
          <p>Kami pakai untuk mencarikan proyek yang Anda sukai.</p>
        </div>
        <Field label="Peran yang Anda tuju" htmlFor="vo-goal" error={errors.target_role}>
          <Select id="vo-goal" options={meta.target_roles} value={goals.target_role} onChange={(e) => setGoals({ ...goals, target_role: e.target.value })} invalid={!!errors.target_role} />
        </Field>
        <Field group label="Keahlian yang ingin dipelajari" optional hint="Maksimal 10.">
          <ChipGroup options={meta.skills} value={goals.skills_to_learn} onChange={(v) => setGoals({ ...goals, skills_to_learn: v })} max={10} />
        </Field>
        <Field group label="Jenis usaha yang ingin dibantu" error={errors.domains_of_interest}>
          <ChipGroup
            options={meta.sectors.filter((x) => x.value !== "other")}
            value={goals.domains_of_interest}
            onChange={(v) => setGoals({ ...goals, domains_of_interest: v })}
            invalid={!!errors.domains_of_interest}
          />
        </Field>
        <Field group label="Kenapa Anda menjadi relawan?" hint="1 = tidak sama sekali, 5 = sangat sesuai" error={errors.motives}>
          <div className={s.motives}>
            {meta.motives.map((m) => {
              const key = m.value as keyof Motives;
              return (
                <div key={m.value} className={s.motive}>
                  <span>{m.label}</span>
                  <Segmented
                    scale
                    label={m.label}
                    options={SCALE}
                    value={goals.motives[key] ? String(goals.motives[key]) : null}
                    onChange={(v) => setGoals({ ...goals, motives: { ...goals.motives, [key]: Number(v) } })}
                  />
                </div>
              );
            })}
          </div>
        </Field>
        <p className={s.hintText}>Tujuan Anda hanya dipakai untuk mencarikan proyek yang Anda sukai. Tidak pernah dihitung sebagai keahlian.</p>
        {nav(saveGoals, "Lanjut: tinjau", { back: 3 })}
      </>
    );
  } else {
    const missing: { label: string; step: number }[] = [];
    if (!data.basics.hours_per_week) missing.push({ label: "Ketersediaan belum diisi", step: 0 });
    if (!evidenceCount) missing.push({ label: "Tambahkan minimal satu pengalaman atau proyek", step: 1 });
    if (!data.goals.target_role) missing.push({ label: "Tujuan belum diisi", step: 4 });
    const edit = (n: number) => (
      <button type="button" className={s.editLink} onClick={() => go(n)}>
        Ubah
      </button>
    );
    body = (
      <>
        <div className={s.stepHead}>
          <h2>{initial.completed ? "Profil Anda" : "Hampir selesai"}</h2>
          <p>Cek sekali lagi. Semua bisa diubah nanti.</p>
        </div>
        <KeyValue
          rows={[
            [<>Ketersediaan {edit(0)}</>, review.avail],
            [<>Pengalaman {edit(1)}</>, data.items.experience.length ? `${data.items.experience.length} item` : null],
            [
              <>Portofolio {edit(2)}</>,
              data.items.portfolio.length || data.items.certificate.length
                ? `${data.items.portfolio.length} proyek · ${data.items.certificate.length} sertifikat`
                : null,
            ],
            [<>Keahlian ditulis {edit(3)}</>, data.skills.length ? String(data.skills.length) : "0"],
            [<>Tujuan {edit(4)}</>, labelOf(meta.target_roles, data.goals.target_role)],
          ]}
        />
        {missing.length ? (
          <FormAlert tone="warn">
            Belum bisa disimpan: {missing.map((m) => m.label.toLowerCase()).join("; ")}.
          </FormAlert>
        ) : meta.ai_enabled ? (
          <FormAlert tone="info">
            AI kami membaca setiap pengalaman dan proyek secara terpisah, mencari keahlian beserta kutipan buktinya dari teks
            Anda, lalu Anda yang memeriksa hasilnya. Sekitar 30 detik.
          </FormAlert>
        ) : (
          <FormAlert tone="info">
            Analisis AI belum aktif di server ini, jadi keahlian Anda tetap berstatus &ldquo;diklaim&rdquo; dulu. Data Anda tersimpan dan
            bisa dianalisis nanti dari halaman profil.
          </FormAlert>
        )}
        {nav(
          finish,
          meta.ai_enabled ? (initial.completed ? "Simpan & analisis ulang" : "Analisis profil saya") : initial.completed ? "Simpan profil" : "Simpan & selesai",
          { back: 4, finish: true },
        )}
      </>
    );
  }

  return (
    <div className={s.wizard}>
      <Steps steps={STEPS} current={step} />
      <section className={s.card} aria-live="polite">
        {body}
      </section>
    </div>
  );
}
