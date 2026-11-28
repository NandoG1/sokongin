"use client";

import { useRef, useState } from "react";
import { FormAlert, Segmented, TextArea, TextInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { api, ApiError } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import type { CvItem, Item, ItemType, Meta, Onboarding } from "@/lib/types";
import s from "./onboarding.module.css";

const TYPE_LABEL: Record<ItemType, string> = { experience: "Pengalaman", portfolio: "Proyek", certificate: "Sertifikat" };
type Row = CvItem & { pick: boolean };

const needsDetail = (r: Row) => r.type !== "certificate";
function problems(r: Row): string[] {
  if (!needsDetail(r)) return [];
  const p = [];
  if (!r.year) p.push("tahun");
  if (!r.role) p.push("peran");
  if ((r.description ?? "").trim().length < 10) p.push("deskripsi");
  return p;
}

/** Prototype "Impor dari CV (PDF)": Gemini splits the CV into items; the volunteer reviews,
 * fills what the CV did not say, and picks what to add. Nothing is saved before that. */
export function CvImport({ data, meta, onDone }: { data: Onboarding; meta: Meta; onDone: (o: Onboarding) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<null | "read" | "save">(null);
  const [error, setError] = useState<string | null>(null);
  const thisYear = new Date().getFullYear();

  const open = () => {
    setFile(null);
    setRows(null);
    setError(null);
    dialog.current?.showModal();
  };

  async function read() {
    if (!file) return;
    setBusy("read");
    setError(null);
    const body = new FormData();
    body.set("file", file);
    try {
      const res = await api<{ items: CvItem[] }>("/api/volunteer/cv", { body });
      setRows(res.items.map((it) => ({ ...it, pick: true })));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "CV gagal dibaca. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  const update = (i: number, patch: Partial<Row>) => setRows((r) => r && r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const picked = rows?.filter((r) => r.pick) ?? [];
  const blocked = picked.filter((r) => problems(r).length);

  async function save() {
    if (!rows || !picked.length || blocked.length) return;
    setBusy("save");
    setError(null);
    try {
      const byType: Partial<Record<ItemType, Item[]>> = {};
      for (const r of picked) {
        const { pick: _p, type, ...item } = r;
        void _p;
        (byType[type] ??= []).push(item);
      }
      for (const [type, items] of Object.entries(byType) as [ItemType, Item[]][]) {
        const existing = data.items[type].length + items.length > 20 ? null : data.items[type];
        if (!existing) throw new ApiError(422, `Maksimal 20 item ${TYPE_LABEL[type].toLowerCase()}.`);
        await api(`/api/volunteer/items/${type}`, { method: "PUT", body: { items: [...existing, ...items] } });
      }
      onDone(await api<Onboarding>("/api/volunteer/onboarding"));
      dialog.current?.close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan item. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <Button
        variant="soft"
        size="sm"
        icon="upload"
        onClick={open}
        disabled={!meta.ai_enabled}
        title={meta.ai_enabled ? undefined : "Butuh AI, tapi GEMINI_API_KEY belum diisi di server"}
      >
        Impor dari CV (PDF)
      </Button>

      <dialog ref={dialog} className={s.dialog} aria-labelledby="cv-title">
        <div className={s.dialogBody}>
          <div className={s.dialogHead}>
            <h2 id="cv-title">Impor dari CV</h2>
            <button type="button" className={s.iconBtn} onClick={() => dialog.current?.close()} aria-label="Tutup">
              <Icon name="close" size={20} />
            </button>
          </div>

          {!rows ? (
            <>
              <p className={s.hintText} style={{ fontSize: 15 }}>
                AI membaca CV Anda dan memecahnya jadi pengalaman, proyek, dan sertifikat. Anda bisa memeriksa dan memilih
                sebelum ada yang ditambahkan. File CV tidak disimpan.
              </p>
              <input
                ref={input}
                type="file"
                accept="application/pdf"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (f.type !== "application/pdf") return setError("File harus berformat PDF.");
                  if (f.size > 5 * 1024 * 1024) return setError(`File terlalu besar (${formatBytes(f.size)}). Maksimal 5 MB.`);
                  setError(null);
                  setFile(f);
                }}
              />
              <button type="button" className={s.cvDrop} onClick={() => input.current?.click()} disabled={busy === "read"}>
                <span className={s.itemIcon}>
                  <Icon name="file" size={22} />
                </span>
                <span className={s.itemText}>
                  <b>{file ? file.name : "Pilih file CV"}</b>
                  <span>{file ? formatBytes(file.size) : "PDF, maks. 5 MB"}</span>
                </span>
              </button>
              <FormAlert>{error}</FormAlert>
              <div className={s.editorActions}>
                <Button variant="ghost" onClick={() => dialog.current?.close()}>
                  Batal
                </Button>
                <Button icon="zap" onClick={read} disabled={!file} loading={busy === "read"}>
                  {busy === "read" ? "Membaca CV…" : "Baca CV"}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className={s.hintText} style={{ fontSize: 15 }}>
                Kami menemukan {rows.length} item. Hapus centang yang tidak ingin ditambahkan, dan lengkapi yang ditandai.
              </p>
              <ul className={s.cvList}>
                {rows.map((r, i) => {
                  const miss = problems(r);
                  return (
                    <li key={i} className={s.cvRow} data-off={!r.pick || undefined}>
                      <label className={s.cvPick}>
                        <input type="checkbox" checked={r.pick} onChange={(e) => update(i, { pick: e.target.checked })} />
                        <span>
                          <span className={s.cvType}>{TYPE_LABEL[r.type]}</span>
                          <b>{r.title}</b>
                          <span className={s.cvMeta}>
                            {[r.year, r.role === "lead" ? "Memimpin" : r.role === "contributor" ? "Berkontribusi" : null, r.issuer]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                      </label>
                      {r.pick && needsDetail(r) ? (
                        <div className={s.cvFix}>
                          <TextInput
                            type="number"
                            inputMode="numeric"
                            min={1970}
                            max={thisYear + 1}
                            placeholder="Tahun"
                            aria-label={`Tahun untuk ${r.title}`}
                            value={r.year ?? ""}
                            onChange={(e) => update(i, { year: e.target.value ? Number(e.target.value) : null })}
                            invalid={!r.year}
                          />
                          <Segmented label={`Peran untuk ${r.title}`} options={meta.item_roles} value={r.role} onChange={(v) => update(i, { role: v })} />
                          <TextArea
                            rows={2}
                            aria-label={`Deskripsi ${r.title}`}
                            value={r.description ?? ""}
                            onChange={(e) => update(i, { description: e.target.value })}
                            invalid={(r.description ?? "").trim().length < 10}
                          />
                          {miss.length ? <span className={s.cvMiss}>Lengkapi: {miss.join(", ")}</span> : null}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <FormAlert>{error}</FormAlert>
              <div className={s.editorActions}>
                <Button variant="ghost" onClick={() => setRows(null)} disabled={busy === "save"}>
                  Pilih file lain
                </Button>
                <Button icon="check" onClick={save} disabled={!picked.length || blocked.length > 0} loading={busy === "save"}>
                  Tambahkan {picked.length} item
                </Button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
