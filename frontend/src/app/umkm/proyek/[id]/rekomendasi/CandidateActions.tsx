"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { KeyValue } from "@/components/app/ui";
import { Field, FormAlert, TextArea } from "@/components/forms/Fields";
import s from "@/components/match/match.module.css";
import { Button, ButtonLink } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import { firstName } from "@/lib/format";

type Props = {
  projectId: number;
  roleId: number;
  roleName: string;
  volunteer: { id: number; name: string };
  canInvite: boolean;
  canHide: boolean;
  message: string;
  hours: number;
  duration: string;
  start: string;
  reasons: string[];
  /** Hide the "Lihat profil" link (already on the profile page). */
  onProfile?: boolean;
};

/** "Undang" (prototype modal invite) and "Tidak cocok" (modal notfit). */
export function CandidateActions(props: Props) {
  const { projectId, roleId, roleName, volunteer, canInvite, canHide, reasons } = props;
  const router = useRouter();
  const inviteRef = useRef<HTMLDialogElement>(null);
  const hideRef = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState(props.message);
  const [reason, setReason] = useState(reasons[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(path: string, body: Record<string, unknown>, dialog: HTMLDialogElement | null) {
    setBusy(true);
    setError(null);
    try {
      await api(path, { body });
      dialog?.close();
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.actions}>
      {canInvite ? (
        <Button size="sm" icon="mail" onClick={() => {
            setError(null);
            inviteRef.current?.showModal();
          }}>
          Undang
        </Button>
      ) : null}
      {props.onProfile ? null : (
        <ButtonLink href={`/umkm/proyek/${projectId}/relawan/${volunteer.id}?peran=${roleId}`} size="sm" variant="outline">
          Lihat profil
        </ButtonLink>
      )}
      {canHide && !props.onProfile ? (
        <Button size="sm" variant="ghost" onClick={() => {
            setError(null);
            hideRef.current?.showModal();
          }}>
          Tidak cocok
        </Button>
      ) : null}

      <dialog ref={inviteRef} className={s.dialog} aria-labelledby={`inv-${volunteer.id}`}>
        <form
          method="dialog"
          className={s.dialogBody}
          onSubmit={(e) => {
            e.preventDefault();
            run(`/api/umkm/projects/${projectId}/invitations`, { role_id: roleId, volunteer_id: volunteer.id, message }, inviteRef.current);
          }}
        >
          <h2 id={`inv-${volunteer.id}`}>
            Undang {firstName(volunteer.name)} ke &ldquo;{roleName}&rdquo;
          </h2>
          <Field label="Pesan" htmlFor={`inv-msg-${volunteer.id}`} hint="Ditulis otomatis dari permintaan Anda. Silakan ubah.">
            <TextArea id={`inv-msg-${volunteer.id}`} rows={4} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
          </Field>
          <KeyValue
            rows={[
              ["Peran", roleName],
              ["Waktu", `~${props.hours} jam/minggu · ${props.duration.toLowerCase()}`],
              ["Mulai", props.start],
              ["Batas jawaban", "5 hari"],
            ]}
          />
          <p className="visually-hidden">Relawan mendapat email berisi undangan ini.</p>
          <FormAlert>{error}</FormAlert>
          <div className={s.dialogActions}>
            <Button variant="ghost" onClick={() => inviteRef.current?.close()} disabled={busy}>
              Batal
            </Button>
            <Button type="submit" icon="mail" loading={busy}>
              Kirim undangan
            </Button>
          </div>
        </form>
      </dialog>

      <dialog ref={hideRef} className={s.dialog} aria-labelledby={`nf-${volunteer.id}`}>
        <form
          method="dialog"
          className={s.dialogBody}
          onSubmit={(e) => {
            e.preventDefault();
            run(`/api/umkm/projects/${projectId}/hide`, { role_id: roleId, volunteer_id: volunteer.id, reason }, hideRef.current);
          }}
        >
          <h2 id={`nf-${volunteer.id}`}>Kenapa {firstName(volunteer.name)} kurang cocok?</h2>
          <div className={s.reasons} role="radiogroup" aria-label="Alasan">
            {reasons.map((r) => (
              <label key={r} className={s.reason}>
                <input type="radio" name={`nf-r-${volunteer.id}`} value={r} checked={reason === r} onChange={() => setReason(r)} />
                {r}
              </label>
            ))}
          </div>
          <p>Jawaban Anda membantu kami memperbaiki rekomendasi.</p>
          <FormAlert>{error}</FormAlert>
          <div className={s.dialogActions}>
            <Button variant="ghost" onClick={() => hideRef.current?.close()} disabled={busy}>
              Batal
            </Button>
            <Button type="submit" loading={busy}>
              Sembunyikan dari daftar
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

/** "Undang keduanya": invites the suggested team, one person per role. */
export function InviteTeam({
  projectId,
  members,
}: {
  projectId: number;
  members: { role_id: number; volunteer_id: number; name: string; message: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function inviteAll() {
    setBusy(true);
    setError(null);
    try {
      for (const m of members) {
        await api(`/api/umkm/projects/${projectId}/invitations`, { body: { role_id: m.role_id, volunteer_id: m.volunteer_id, message: m.message } });
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Sebagian undangan gagal dikirim.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 8, justifyItems: "end" }}>
      <Button size="sm" icon="users" onClick={inviteAll} loading={busy}>
        {members.length === 2 ? "Undang keduanya" : `Undang ${members.length} orang`}
      </Button>
      <FormAlert>{error}</FormAlert>
    </div>
  );
}
