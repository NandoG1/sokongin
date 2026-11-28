"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { KeyValue } from "@/components/app/ui";
import { Checkbox, Field, FormAlert, TextArea, TextInput } from "@/components/forms/Fields";
import s from "@/components/match/match.module.css";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";

/** "Saya tertarik": a signal to the owner. Inviting stays their decision. */
export function InterestButton({ roleId, interested }: { roleId: number; interested: boolean }) {
  const router = useRouter();
  const [done, setDone] = useState(interested);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (done)
    return (
      <Button size="sm" variant="soft" icon="check" disabled>
        Minat terkirim
      </Button>
    );
  return (
    <>
      <Button
        size="sm"
        icon="heart"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await api(`/api/volunteer/opportunities/${roleId}/interest`, { method: "POST" });
            setDone(true);
            router.refresh();
          } catch (err) {
            setError(err instanceof ApiError ? err.message : "Gagal mengirim.");
          } finally {
            setBusy(false);
          }
        }}
      >
        Saya tertarik
      </Button>
      <FormAlert>{error}</FormAlert>
    </>
  );
}

const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

/** Prototype modals "vaccept" and "vdecline". */
export function InvitationActions({
  invitationId,
  business,
  roleName,
  hours,
  duration,
  teammates,
  reasons,
  compact,
}: {
  invitationId: number;
  business: string;
  roleName: string;
  hours: number;
  duration: string;
  teammates: string[];
  reasons: string[];
  compact?: boolean;
}) {
  const router = useRouter();
  const acceptRef = useRef<HTMLDialogElement>(null);
  const declineRef = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState(reasons[0]);
  const [pause, setPause] = useState(false);
  const [pauseUntil, setPauseUntil] = useState(inDays(30));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(kind: "accept" | "decline") {
    setBusy(true);
    setError(null);
    try {
      const body = kind === "accept" ? { note } : { reason, note: note || null, pause_until: pause ? pauseUntil : null };
      await api(`/api/volunteer/invitations/${invitationId}/${kind}`, { body });
      (kind === "accept" ? acceptRef : declineRef).current?.close();
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan jawaban.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.actions}>
      <Button size="sm" icon="check" onClick={() => { setError(null); acceptRef.current?.showModal(); }}>
        Terima
      </Button>
      <Button size="sm" variant={compact ? "ghost" : "outline"} onClick={() => { setError(null); declineRef.current?.showModal(); }}>
        Tolak
      </Button>

      <dialog ref={acceptRef} className={s.dialog} aria-labelledby={`va-${invitationId}`}>
        <form method="dialog" className={s.dialogBody} onSubmit={(e) => { e.preventDefault(); send("accept"); }}>
          <h2 id={`va-${invitationId}`}>
            Bergabung dengan {business} sebagai {roleName}?
          </h2>
          <KeyValue
            rows={[
              ["Waktu", `~${hours} jam/minggu selama ${duration.toLowerCase()}`],
              ["Rekan tim", teammates.length ? teammates.join(", ") : "Hanya Anda"],
            ]}
          />
          <p>Email Anda akan dibagikan ke pemilik usaha{teammates.length ? " dan rekan tim" : ""} supaya bisa langsung bekerja sama.</p>
          <Field label={`Pesan untuk pemilik ${business}`} htmlFor={`va-note-${invitationId}`} optional>
            <TextArea id={`va-note-${invitationId}`} rows={2} maxLength={500} placeholder="Contoh: Siap, Bu! Kita mulai dengan telepon singkat minggu ini ya." value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <FormAlert>{error}</FormAlert>
          <div className={s.dialogActions}>
            <Button variant="ghost" onClick={() => acceptRef.current?.close()} disabled={busy}>
              Kembali
            </Button>
            <Button type="submit" loading={busy}>
              Terima &amp; bergabung
            </Button>
          </div>
        </form>
      </dialog>

      <dialog ref={declineRef} className={s.dialog} aria-labelledby={`vd-${invitationId}`}>
        <form method="dialog" className={s.dialogBody} onSubmit={(e) => { e.preventDefault(); send("decline"); }}>
          <h2 id={`vd-${invitationId}`}>Tolak undangan ini?</h2>
          <p>Beri tahu alasannya supaya kami mengundang Anda ke proyek yang lebih cocok.</p>
          <div className={s.reasons} role="radiogroup" aria-label="Alasan menolak">
            {reasons.map((r) => (
              <label key={r} className={s.reason}>
                <input type="radio" name={`vd-r-${invitationId}`} value={r} checked={reason === r} onChange={() => setReason(r)} />
                {r}
              </label>
            ))}
          </div>
          <Checkbox checked={pause} onChange={setPause}>
            Jeda undangan saya sampai tanggal tertentu
          </Checkbox>
          {pause ? (
            <Field label="Jeda sampai" htmlFor={`vd-until-${invitationId}`} hint={`Sampai ${formatDate(pauseUntil)} Anda tidak direkomendasikan ke UMKM.`}>
              <TextInput id={`vd-until-${invitationId}`} type="date" min={inDays(0)} max={inDays(180)} value={pauseUntil} onChange={(e) => setPauseUntil(e.target.value)} />
            </Field>
          ) : null}
          <FormAlert>{error}</FormAlert>
          <div className={s.dialogActions}>
            <Button variant="ghost" onClick={() => declineRef.current?.close()} disabled={busy}>
              Kembali
            </Button>
            <Button type="submit" variant="dangerSolid" loading={busy}>
              Tolak undangan
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

/** "Terbuka untuk undangan": resume after a pause. */
export function ResumeInvites() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      variant="outline"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await api("/api/volunteer/invites-pause", { method: "PUT", body: { until: null } });
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
    >
      Aktifkan lagi
    </Button>
  );
}
