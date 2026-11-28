"use client";

import { useState } from "react";
import { Field, FormAlert, Row2, Segmented, Select, TextArea, TextInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { labelOf } from "@/lib/format";
import type { Item, ItemType, Meta } from "@/lib/types";
import s from "./onboarding.module.css";

type Saved = Item & { id: number };

const COPY: Record<ItemType, { add: string; empty: string; titleLabel: string; titlePh: string; descLabel?: string; descPh?: string; descHint?: string }> = {
  experience: {
    add: "Tambah pengalaman",
    empty: "Belum ada pengalaman. Magang, kerja paruh waktu, organisasi, atau mengajar juga dihitung.",
    titleLabel: "Judul",
    titlePh: "Contoh: Asisten dosen, Dasar Pemrograman",
    descLabel: "Apa yang Anda lakukan, untuk siapa, dan apa hasilnya?",
    descPh: "Contoh: Memandu praktikum mingguan untuk 40 mahasiswa baru, menjelaskan konsep ke pemula, menyiapkan lembar latihan.",
    descHint: 'Tips: sebut siapa yang memakai hasil kerja Anda. Bagus: "melatih pemilik yang tidak teknis".',
  },
  portfolio: {
    add: "Tambah proyek",
    empty: "Belum ada proyek. Proyek pribadi, tugas kuliah, atau bantu usaha keluarga juga boleh.",
    titleLabel: "Nama proyek",
    titlePh: "Contoh: Sistem pesanan untuk katering ibu",
    descLabel: "Ceritakan proyeknya",
    descPh: "Contoh: Pencatatan pesanan di Google Sheets untuk usaha katering, lalu melatih ibu memakainya sendiri.",
    descHint: "Sebut alat yang dipakai dan hasilnya untuk pemilik usaha.",
  },
  certificate: {
    add: "Tambah sertifikat",
    empty: "Belum ada sertifikat. Bagian ini opsional.",
    titleLabel: "Nama sertifikat",
    titlePh: "Contoh: Google Data Analytics",
  },
};

const blank = (): Item => ({ title: "", description: "", year: null, role: null, domain: null, issuer: "", url: "" });

/** List + inline editor for one item type. Every add/edit/delete is saved right away. */
export function ItemsEditor({
  type,
  items,
  meta,
  onSave,
  onDirtyChange,
}: {
  type: ItemType;
  items: Saved[];
  meta: Meta;
  onSave: (items: Item[]) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const c = COPY[type];
  const needsDetail = type !== "certificate";
  const [draft, setDraft] = useState<Item | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const thisYear = new Date().getFullYear();

  const open = (item?: Saved) => {
    setDraft(item ? { ...item } : blank());
    setEditingId(item?.id ?? null);
    setErrors({});
    setFormError(null);
    onDirtyChange?.(true);
  };
  const close = () => {
    setDraft(null);
    setEditingId(null);
    onDirtyChange?.(false);
  };
  const set = (k: keyof Item, v: string | number | null) => {
    setDraft((d) => (d ? { ...d, [k]: v } : d));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  async function commit() {
    if (!draft) return;
    const e: Record<string, string> = {};
    if (draft.title.trim().length < 2) e.title = `${c.titleLabel} wajib diisi.`;
    if (needsDetail) {
      if (!draft.year) e.year = "Tahun wajib diisi.";
      if (!draft.role) e.role = "Pilih peran Anda.";
      if ((draft.description ?? "").trim().length < 10) e.description = "Ceritakan minimal satu kalimat.";
    }
    if (draft.year && (draft.year < 1970 || draft.year > thisYear + 1)) e.year = `Tahun antara 1970 dan ${thisYear + 1}.`;
    setErrors(e);
    if (Object.keys(e).length) return;

    const next: Item[] =
      editingId != null ? items.map((it) => (it.id === editingId ? { ...draft, id: editingId } : it)) : [...items, draft];
    setBusy(true);
    try {
      await onSave(next);
      close();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    setBusy(true);
    try {
      await onSave(items.filter((it) => it.id !== id));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menghapus.");
    } finally {
      setBusy(false);
    }
  }

  const meta2 = (it: Saved) =>
    [
      it.year,
      it.role ? (it.role === "lead" ? "Memimpin" : "Berkontribusi") : null,
      labelOf(meta.sectors, it.domain),
      it.issuer,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <div className={s.items}>
      {items.length ? (
        <ul className={s.itemList}>
          {items.map((it) => (
            <li key={it.id} className={s.item} data-editing={editingId === it.id || undefined}>
              <span className={s.itemIcon} aria-hidden="true">
                <Icon name={type === "experience" ? "briefcase" : type === "portfolio" ? "laptop" : "award"} size={20} />
              </span>
              <span className={s.itemText}>
                <b>{it.title}</b>
                <span>{meta2(it)}</span>
                {it.description ? <span className={s.itemDesc}>{it.description}</span> : null}
              </span>
              <span className={s.itemActions}>
                <button type="button" className={s.iconBtn} onClick={() => open(it)} aria-label={`Ubah ${it.title}`} disabled={busy}>
                  <Icon name="edit" size={18} />
                </button>
                <button type="button" className={s.iconBtn} onClick={() => remove(it.id)} aria-label={`Hapus ${it.title}`} disabled={busy}>
                  <Icon name="trash" size={18} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : draft ? null : (
        <p className={s.emptyItems}>{c.empty}</p>
      )}

      {draft ? (
        <div className={s.editor}>
          <h3 className={s.editorTitle}>{editingId != null ? "Ubah" : c.add}</h3>
          <Field label={c.titleLabel} htmlFor={`it-${type}-title`} error={errors.title}>
            <TextInput id={`it-${type}-title`} placeholder={c.titlePh} value={draft.title} onChange={(e) => set("title", e.target.value)} invalid={!!errors.title} />
          </Field>

          {type === "certificate" ? (
            <Row2>
              <Field label="Penerbit" htmlFor="it-issuer" optional>
                <TextInput id="it-issuer" placeholder="Contoh: Coursera" value={draft.issuer ?? ""} onChange={(e) => set("issuer", e.target.value)} />
              </Field>
              <Field label="Tahun" htmlFor="it-year" optional error={errors.year}>
                <TextInput
                  id="it-year"
                  type="number"
                  inputMode="numeric"
                  min={1970}
                  max={thisYear + 1}
                  value={draft.year ?? ""}
                  onChange={(e) => set("year", e.target.value ? Number(e.target.value) : null)}
                  invalid={!!errors.year}
                />
              </Field>
            </Row2>
          ) : (
            <>
              <Row2>
                <Field label="Tahun" htmlFor={`it-${type}-year`} error={errors.year}>
                  <TextInput
                    id={`it-${type}-year`}
                    type="number"
                    inputMode="numeric"
                    min={1970}
                    max={thisYear + 1}
                    placeholder={String(thisYear)}
                    value={draft.year ?? ""}
                    onChange={(e) => set("year", e.target.value ? Number(e.target.value) : null)}
                    invalid={!!errors.year}
                  />
                </Field>
                {type === "portfolio" ? (
                  <Field label="Bidang usaha" htmlFor="it-domain" optional>
                    <Select id="it-domain" options={meta.sectors} value={draft.domain ?? ""} onChange={(e) => set("domain", e.target.value || null)} />
                  </Field>
                ) : (
                  <span />
                )}
              </Row2>
              <Field group label="Peran Anda" error={errors.role}>
                <Segmented label="Peran Anda" options={meta.item_roles} value={draft.role} onChange={(v) => set("role", v)} />
              </Field>
              <Field label={c.descLabel} htmlFor={`it-${type}-desc`} hint={c.descHint} error={errors.description}>
                <TextArea
                  id={`it-${type}-desc`}
                  rows={4}
                  placeholder={c.descPh}
                  value={draft.description ?? ""}
                  onChange={(e) => set("description", e.target.value)}
                  invalid={!!errors.description}
                />
              </Field>
            </>
          )}

          {type !== "experience" ? (
            <Field label="Tautan" htmlFor={`it-${type}-url`} optional hint="GitHub, Google Drive, atau halaman sertifikat.">
              <TextInput id={`it-${type}-url`} type="url" inputMode="url" placeholder="https://" value={draft.url ?? ""} onChange={(e) => set("url", e.target.value)} />
            </Field>
          ) : null}

          <FormAlert>{formError}</FormAlert>
          <div className={s.editorActions}>
            <Button variant="ghost" onClick={close} disabled={busy}>
              Batal
            </Button>
            <Button onClick={commit} loading={busy} icon="check">
              {editingId != null ? "Simpan perubahan" : "Tambahkan"}
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="soft" icon="plus" onClick={() => open()} disabled={busy || items.length >= 20}>
          {c.add}
        </Button>
      )}
    </div>
  );
}
