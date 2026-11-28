"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Banner } from "@/components/app/ui";
import { Checkbox, Field, FormAlert, TextArea } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import type { AdminDetail } from "@/lib/types";
import s from "../../admin.module.css";

/** Prototype "a-detail" decision card: two manual checks gate Approve; Reject needs a reason. */
export function DecisionPanel({ item, reasons }: { item: AdminDetail; reasons: string[] }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [nikOk, setNikOk] = useState(false);
  const [nibOk, setNibOk] = useState(false);
  const [reason, setReason] = useState(reasons[0]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<null | "approve" | "reject" | "reset">(null);
  const [error, setError] = useState<string | null>(null);

  async function act(kind: "approve" | "reject" | "reset") {
    setBusy(kind);
    setError(null);
    try {
      const body =
        kind === "approve" ? { nik_matches_ktp: nikOk, nib_active: nibOk } : kind === "reject" ? { reason, note } : undefined;
      await api(`/api/admin/verifications/${item.id}/${kind}`, { method: "POST", body });
      dialogRef.current?.close();
      setNikOk(false);
      setNibOk(false);
      setNote("");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan keputusan. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  if (!item.is_current) {
    return (
      <Banner tone="info" icon="info" title="Pengajuan lama">
        Pemilik sudah mengirim ulang data. Keputusan diambil pada pengajuan terbaru.
      </Banner>
    );
  }

  if (item.status === "approved") {
    return (
      <div className={s.manual}>
        <Banner tone="ok" icon="check" title="Disetujui">
          Akun aktif, semua fitur terbuka untuk pemilik.
        </Banner>
        <FormAlert>{error}</FormAlert>
        <Button variant="ghost" size="sm" block onClick={() => act("reset")} loading={busy === "reset"}>
          Batalkan persetujuan
        </Button>
      </div>
    );
  }

  if (item.status === "rejected") {
    return (
      <div className={s.manual}>
        <Banner tone="danger" icon="close" title="Ditolak">
          {item.reject_reason}
          {item.reject_note ? <> · &ldquo;{item.reject_note}&rdquo;</> : null}
        </Banner>
        <p className={s.small}>Pemilik melihat alasan ini dan bisa memperbaiki data tanpa membuat akun baru.</p>
        <FormAlert>{error}</FormAlert>
        <Button variant="ghost" size="sm" block onClick={() => act("reset")} loading={busy === "reset"}>
          Kembalikan ke antrean
        </Button>
      </div>
    );
  }

  return (
    <div className={s.manual}>
      <p className={s.small}>Centang kedua pemeriksaan manual sebelum menyetujui.</p>
      <Checkbox checked={nikOk} onChange={setNikOk}>
        NIK dan nama sesuai dengan foto KTP
      </Checkbox>
      <Checkbox checked={nibOk} onChange={setNibOk}>
        NIB aktif dan nama usaha sesuai (dicek di{" "}
        <a href="https://oss.go.id" target="_blank" rel="noreferrer" style={{ color: "var(--teal-700)", fontWeight: 700 }}>
          OSS
        </a>
        )
      </Checkbox>
      <FormAlert>{error}</FormAlert>
      <div className={s.buttons}>
        <Button size="lg" block icon="shield" disabled={!(nikOk && nibOk)} loading={busy === "approve"} onClick={() => act("approve")}>
          Setujui akun
        </Button>
        <Button
          variant="danger"
          block
          onClick={() => {
            setError(null);
            dialogRef.current?.showModal();
          }}
        >
          Tolak dengan alasan
        </Button>
      </div>
      <p className={s.small}>Pemilik melihat hasilnya di beranda akunnya.</p>

      <dialog ref={dialogRef} className={s.dialog} aria-labelledby="rj-title">
        <form
          method="dialog"
          className={s.dialogBody}
          onSubmit={(e) => {
            e.preventDefault();
            act("reject");
          }}
        >
          <h2 id="rj-title">Tolak pengajuan</h2>
          <p>Pemilik melihat alasan ini dan bisa memperbaiki data tanpa membuat akun baru.</p>
          <div className={s.reasons} role="radiogroup" aria-label="Alasan penolakan">
            {reasons.map((r) => (
              <label key={r} className={s.reason}>
                <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
                {r}
              </label>
            ))}
          </div>
          <Field label="Catatan untuk pemilik" htmlFor="rj-note" optional>
            <TextArea
              id="rj-note"
              rows={2}
              maxLength={500}
              placeholder="Contoh: Mohon unggah ulang foto KTP yang lebih jelas."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          <FormAlert>{error}</FormAlert>
          <div className={s.dialogActions}>
            <Button variant="ghost" onClick={() => dialogRef.current?.close()} disabled={busy === "reject"}>
              Batal
            </Button>
            <Button type="submit" variant="dangerSolid" loading={busy === "reject"}>
              Tolak pengajuan
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
