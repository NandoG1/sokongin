import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Grid, KeyValue, Page, StatusPill } from "@/components/app/ui";
import { AdminShell } from "@/components/app/shells";
import { Icon } from "@/components/ui/Icon";
import { formatBytes, formatDateTime, groupDigits, timeAgo } from "@/lib/format";
import { getMeta, load, requireRole } from "@/lib/server";
import type { AdminDetail, Queue } from "@/lib/types";
import s from "../../admin.module.css";
import { DecisionPanel } from "./DecisionPanel";

export const metadata: Metadata = { title: "Detail pengajuan" };

const ACTION_LABEL: Record<AdminDetail["history"][number]["action"], string> = {
  submitted: "Pengajuan dikirim",
  approved: "Disetujui",
  rejected: "Ditolak",
  reset: "Dikembalikan ke antrean",
};

/** Prototype "a-detail". */
export default async function AdminDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("admin");
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [item, meta, queue] = await Promise.all([
    load<AdminDetail>(`/api/admin/verifications/${id}`),
    getMeta(),
    load<Queue>("/api/admin/verifications?status=pending"),
  ]);

  return (
    <AdminShell me={me} pending={queue.counts.pending}>
      <Page>
        <Link href="/admin" className={s.back}>
          <Icon name="arrowLeft" size={16} />
          Antrean verifikasi
        </Link>
        <div className={s.detailHead}>
          <div>
            <p className={s.code}>{item.code}</p>
            <h1 className={s.detailTitle}>{item.business_name}</h1>
          </div>
          <StatusPill status={item.status} />
        </div>

        <Grid cols="side">
          <div style={{ display: "grid", gap: 20 }}>
            <Card title="Data pemilik & usaha">
              <KeyValue
                rows={[
                  ["Nama pemilik (KTP)", item.owner_name],
                  ...(item.account_name !== item.owner_name ? ([["Nama di akun", item.account_name]] as [string, string][]) : []),
                  ["NIK", <span key="nik" className={s.mono}>{groupDigits(item.nik)}</span>],
                  ["Nama usaha", item.business_name],
                  ["NIB", <span key="nib" className={s.mono}>{item.nib}</span>],
                  ["Bidang", item.sector],
                  ["Lokasi", [item.city, item.province].filter(Boolean).join(", ") || null],
                  ["Email", item.email],
                  ["Dikirim", `${formatDateTime(item.submitted_at)} (${timeAgo(item.submitted_at).toLowerCase()})`],
                  ["Pengajuan", item.attempt > 1 ? `ke-${item.attempt} (kirim ulang)` : "pertama"],
                ]}
              />
              {item.description ? <p className={s.small}>&ldquo;{item.description}&rdquo;</p> : null}
            </Card>

            <Card title="Dokumen">
              <div className={s.docs}>
                <div className={s.ktp}>
                  <a href={item.ktp.url} target="_blank" rel="noreferrer" className={s.ktpLink} title="Buka ukuran penuh">
                    {/* plain <img>: the photo is served by the API behind the admin session */}
                    <img src={item.ktp.url} alt={`Foto KTP ${item.owner_name}`} />
                  </a>
                  <span className={s.ktpMeta}>
                    Foto KTP · {item.ktp.name ?? "tanpa nama"} · {formatBytes(item.ktp.size)}. Klik untuk ukuran penuh.
                  </span>
                </div>
                <div className={s.checks}>
                  <h3>Pemeriksaan otomatis</h3>
                  {item.checks.map((c) => (
                    <div key={c.label} className={s.check} data-ok={String(c.ok)}>
                      <Icon name={c.ok === true ? "check" : c.ok === false ? "alert" : "info"} size={18} />
                      <span>{c.label}</span>
                    </div>
                  ))}
                  <p className={s.small}>Pemeriksaan otomatis hanya membantu. Tetap cocokkan dengan foto KTP dan data OSS.</p>
                </div>
              </div>
            </Card>
          </div>

          <div className={s.decision}>
            <Card title="Keputusan" tone={item.status === "pending" && item.is_current ? "highlight" : undefined}>
              <DecisionPanel item={item} reasons={meta.reject_reasons} />
              <div className={s.divider} />
              <h3 style={{ fontSize: 15, fontWeight: 800 }}>Riwayat</h3>
              <ol className={s.history}>
                {item.history.map((h, i) => (
                  <li key={i}>
                    <b>{ACTION_LABEL[h.action]}</b>
                    <span>
                      {formatDateTime(h.created_at)} · {h.actor_is_owner ? "oleh pemilik" : h.actor_name ? `oleh ${h.actor_name}` : ""}
                    </span>
                    {h.reason ? <span>Alasan: {h.reason}</span> : null}
                    {h.note ? <span>&ldquo;{h.note}&rdquo;</span> : null}
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </Grid>
      </Page>
    </AdminShell>
  );
}
