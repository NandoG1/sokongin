"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/app/ui";
import { FormAlert } from "@/components/forms/Fields";
import s from "@/components/match/match.module.css";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";

export function CloseRequest({ projectId }: { projectId: number }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function close() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/umkm/projects/${projectId}/close`, { method: "POST" });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menutup permintaan.");
      setBusy(false);
    }
  }

  return (
    <Card tone="flat">
      <p className={s.small}>Sudah tidak butuh relawan lagi? Menutup permintaan menghentikan rekomendasi dan undangan yang belum dijawab.</p>
      <FormAlert>{error}</FormAlert>
      {confirm ? (
        <div className={s.actions}>
          <Button variant="dangerSolid" size="sm" onClick={close} loading={busy}>
            Ya, tutup permintaan
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirm(false)} disabled={busy}>
            Batal
          </Button>
        </div>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setConfirm(true)}>
          Tutup permintaan
        </Button>
      )}
    </Card>
  );
}
