"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Banner, Card, Grid, KeyValue, PageHead, Pill } from "@/components/app/ui";
import { Checkbox, Field, FormAlert, Segmented, Select } from "@/components/forms/Fields";
import { REQUEST_STEPS } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { Button } from "@/components/ui/Button";
import { Steps } from "@/components/ui/Steps";
import { api, ApiError } from "@/lib/api";
import { labelOf } from "@/lib/format";
import type { Meta, Priority, Project } from "@/lib/types";

type Step = "needs" | "roles" | "publish";
type Added = { skill_id: string; priority: Priority; role_id: number };

/** Prototype r3 (cek kebutuhan, U5), r4 (tim & peran) and r5 (tinjau & publikasikan). */
export function ReviewWizard({ initial, meta }: { initial: Project; meta: Meta }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [step, setStep] = useState<Step>("needs");
  const [skills, setSkills] = useState(() => Object.fromEntries(initial.skills.map((x) => [x.skill_id, { agreed: x.agreed, priority: x.priority }])));
  const [hours, setHours] = useState(() => Object.fromEntries(initial.roles.map((r) => [r.id, r.hours_per_week])));
  const [why, setWhy] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState<Added[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newRole, setNewRole] = useState(String(initial.roles[0]?.id ?? ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inProject = new Set([...p.skills.map((x) => x.skill_id), ...added.map((a) => a.skill_id)]);
  const addable = meta.skills.filter((o) => !inProject.has(o.value));

  async function save(next: Step) {
    setBusy(true);
    setError(null);
    try {
      const out = await api<Project>(`/api/umkm/projects/${p.id}/review`, {
        method: "PUT",
        body: {
          skills: p.skills.map((x) => ({ skill_id: x.skill_id, ...skills[x.skill_id] })),
          added,
          roles: p.roles.map((r) => ({ id: r.id, name: r.name, hours_per_week: Number(hours[r.id]) || r.hours_per_week })),
        },
      });
      setP(out);
      setSkills(Object.fromEntries(out.skills.map((x) => [x.skill_id, { agreed: x.agreed, priority: x.priority }])));
      setAdded([]);
      setStep(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/umkm/projects/${p.id}/publish`, { method: "POST" });
      router.push(`/umkm/proyek/${p.id}/rekomendasi`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memublikasikan.");
      setBusy(false);
    }
  }

  const roleSkills = (roleId: number) => p.skills.filter((x) => x.role_id === roleId && skills[x.skill_id]?.agreed);
  const agreed = p.skills.filter((x) => skills[x.skill_id]?.agreed);
  const must = agreed.filter((x) => skills[x.skill_id].priority === "must_have").length;

  if (step === "needs") {
    return (
      <>
        <Steps steps={REQUEST_STEPS} current={2} />
        <PageHead title="Ini yang kami pahami" sub="Setiap keahlian ditarik dari kebutuhan Anda sendiri. Koreksi kalau ada yang tidak pas." />
        {p.flags.length ? (
          <Banner tone="warn" icon="alert" title="Perlu Anda perhatikan">
            <ul style={{ paddingLeft: 18, display: "grid", gap: 4 }}>
              {p.flags.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </Banner>
        ) : null}
        <Card pad="lg">
          <h2 style={{ fontSize: 18, fontWeight: 800 }}>Kebutuhan Anda</h2>
          <div className={s.needs}>
            {p.needs.map((n) => (
              <div key={n.code} className={s.need}>
                <span className={s.nid}>{n.code}</span>
                <span>
                  <b>{n.text}</b>
                  <span>{n.source === "derived" ? n.origin : `dari: "${n.origin}"`}</span>
                </span>
              </div>
            ))}
          </div>

          <h2 style={{ fontSize: 18, fontWeight: 800, marginTop: 8 }}>Jadi Anda butuh orang yang bisa…</h2>
          <div className={s.list}>
            {p.skills.map((x) => {
              const st = skills[x.skill_id];
              return (
                <div key={x.skill_id} className={s.skill} data-off={!st.agreed || undefined}>
                  <p className={s.because}>
                    {x.source === "owner" ? (
                      <>
                        Ditambahkan oleh Anda → orang yang bisa <b>{x.label.toLowerCase()}</b>.
                      </>
                    ) : (
                      <>
                        Karena Anda ingin <b>{x.want}</b> <span className={s.refs}>({x.need_refs.join(", ")})</span> → Anda butuh orang
                        yang bisa <b>{x.can}</b>.
                      </>
                    )}
                  </p>
                  <div className={s.skillRow}>
                    <div className={s.actions} style={{ alignItems: "center" }}>
                      <Checkbox checked={st.agreed} onChange={(v) => setSkills((m) => ({ ...m, [x.skill_id]: { ...m[x.skill_id], agreed: v } }))}>
                        Setuju
                      </Checkbox>
                      <Segmented
                        label={`Prioritas ${x.label}`}
                        options={[
                          { value: "must_have", label: "Wajib" },
                          { value: "nice_to_have", label: "Bagus jika ada" },
                        ]}
                        value={st.priority}
                        onChange={(v) => setSkills((m) => ({ ...m, [x.skill_id]: { ...m[x.skill_id], priority: v as Priority } }))}
                      />
                    </div>
                    {x.reason ? (
                      <button type="button" className={s.linkBtn} onClick={() => setWhy((w) => ({ ...w, [x.skill_id]: !w[x.skill_id] }))} aria-expanded={!!why[x.skill_id]}>
                        {why[x.skill_id] ? "Tutup" : "Kenapa?"}
                      </button>
                    ) : null}
                  </div>
                  {why[x.skill_id] && x.reason ? <p className={s.why}>{x.reason}</p> : null}
                </div>
              );
            })}
            {added.map((a) => (
              <div key={a.skill_id} className={s.skill}>
                <p className={s.because}>
                  Ditambahkan oleh Anda → orang yang bisa <b>{labelOf(meta.skills, a.skill_id)?.toLowerCase()}</b> ·{" "}
                  {labelOf(meta.priorities, a.priority)}
                </p>
                <button type="button" className={s.linkBtn} onClick={() => setAdded((xs) => xs.filter((y) => y.skill_id !== a.skill_id))}>
                  Batalkan
                </button>
              </div>
            ))}
          </div>

          <Card tone="flat">
            <b style={{ color: "var(--teal-900)" }}>Ada keahlian yang terlewat?</b>
            <div className={s.actions} style={{ alignItems: "flex-end" }}>
              <Field label="Keahlian" htmlFor="rv-add" className={undefined}>
                <Select id="rv-add" options={addable} value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="Pilih keahlian…" />
              </Field>
              {p.roles.length > 1 ? (
                <Field label="Untuk peran" htmlFor="rv-role">
                  <Select
                    id="rv-role"
                    options={p.roles.map((r) => ({ value: String(r.id), label: r.name }))}
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                  />
                </Field>
              ) : null}
              <Button
                variant="outline"
                icon="plus"
                disabled={!newSkill}
                onClick={() => {
                  setAdded((xs) => [...xs, { skill_id: newSkill, priority: "nice_to_have", role_id: Number(newRole) }]);
                  setNewSkill("");
                }}
              >
                Tambah
              </Button>
            </div>
          </Card>
          <p className={s.small}>Setiap koreksi Anda kami catat untuk memperbaiki saran berikutnya.</p>
          <FormAlert>{error}</FormAlert>
          <div className={s.between}>
            <span className={s.small}>
              {agreed.length + added.length} keahlian disetujui · {must} wajib
            </span>
            <Button onClick={() => save("roles")} loading={busy} arrow>
              Sudah benar, lanjut
            </Button>
          </div>
        </Card>
      </>
    );
  }

  if (step === "roles") {
    return (
      <>
        <Steps steps={REQUEST_STEPS} current={3} />
        <PageHead
          title={`Tim Anda: ${p.roles.length} relawan`}
          sub="Setiap peran dicarikan relawannya sendiri. Anda bisa menyesuaikan jam per minggu."
        />
        <div className={s.roleGrid}>
          {p.roles.map((r, i) => (
            <Card key={r.id}>
              <p className={s.small} style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Relawan {i + 1}
              </p>
              <h3 style={{ fontSize: 19, fontWeight: 800 }}>{r.name}</h3>
              <div className={s.pills}>
                {roleSkills(r.id).map((x) => (
                  <Pill key={x.skill_id} tone={skills[x.skill_id].priority === "must_have" ? "brand" : "neutral"}>
                    {x.label}
                  </Pill>
                ))}
                {!roleSkills(r.id).length ? <Pill tone="warn">Belum ada keahlian</Pill> : null}
              </div>
              <div className={s.tasks}>
                <b className={s.small} style={{ color: "var(--teal-900)" }}>
                  Yang akan dikerjakan
                </b>
                {r.responsibilities.map((t) => (
                  <div key={t.code} className={s.task}>
                    <span>{t.code}</span>
                    <span>
                      {t.text} {t.need_refs.length ? <span className={s.refs}>({t.need_refs.join(", ")})</span> : null}
                    </span>
                  </div>
                ))}
              </div>
              <label className={s.hours}>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={hours[r.id]}
                  onChange={(e) => setHours((h) => ({ ...h, [r.id]: Number(e.target.value) }))}
                  aria-label={`Jam per minggu untuk ${r.name}`}
                />
                jam per minggu
              </label>
            </Card>
          ))}
        </div>
        <Grid cols={2}>
          <Card title="Tentang kondisi Anda">
            <KeyValue
              rows={[
                ["Jenis usaha", p.context.domain],
                ["Skala", p.context.org_scale],
                ["Pengguna", p.context.end_user],
                ["Batasan", p.context.constraints.join(", ") || null],
              ]}
            />
          </Card>
          <Card title="Yang didapat relawan">
            <KeyValue
              rows={[
                ["Praktik", agreed.map((x) => x.label).join(", ") || null],
                ["Dampak", p.opportunity.impact || null],
                ["Hasil", p.opportunity.outputs?.join(", ") || null],
                ["Durasi", `${labelOf(meta.durations, p.duration)} · ${labelOf(meta.project_types, p.project_type)?.toLowerCase()}`],
              ]}
            />
            <p className={s.small}>Ditulis AI dari jawaban Anda. Ini yang dilihat relawan.</p>
          </Card>
        </Grid>
        <FormAlert>{error}</FormAlert>
        <div className={s.between}>
          <Button variant="ghost" icon="arrowLeft" onClick={() => setStep("needs")} disabled={busy}>
            Kembali
          </Button>
          <Button onClick={() => save("publish")} loading={busy} arrow>
            Lanjut: tinjau
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <Steps steps={REQUEST_STEPS} current={4} />
      <Card pad="lg">
        <h1 style={{ fontSize: 26, fontWeight: 800 }}>Siap mencari relawan</h1>
        <KeyValue
          rows={[
            ["Permintaan", p.title],
            ["Jenis", `${labelOf(meta.project_types, p.project_type)} · ${labelOf(meta.durations, p.duration)?.toLowerCase()} · mulai ${labelOf(meta.start_prefs, p.start_pref)?.toLowerCase()}`],
            ["Tim", `${p.roles.length} relawan: ${p.roles.map((r) => r.name).join(", ")}`],
            ["Kebutuhan", `${p.needs.length} kebutuhan, ${must} keahlian wajib, ${agreed.length - must} bagus jika ada`],
            ["Cara kerja", `${labelOf(meta.work_modes, p.work_mode)} · Bahasa Indonesia`],
          ]}
        />
        <Banner tone="info" icon="shield" title="Yang dilihat relawan">
          Nama usaha, kota, deskripsi, kebutuhan, peran, dan tugas. Email Anda baru dibagikan setelah relawan menerima undangan. NIK &amp;
          NIB tidak pernah ditampilkan.
        </Banner>
        <FormAlert>{error}</FormAlert>
        <div className={s.between}>
          <Button variant="ghost" icon="arrowLeft" onClick={() => setStep("roles")} disabled={busy}>
            Kembali
          </Button>
          <Button size="lg" icon="users" onClick={publish} loading={busy}>
            Publikasikan &amp; cari relawan
          </Button>
        </div>
      </Card>
    </>
  );
}
