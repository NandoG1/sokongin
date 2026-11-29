import type { Metadata } from "next";
import Link from "next/link";
import { Card, Empty, Page, PageHead, StatusPill } from "@/components/app/ui";
import { AdminShell } from "@/components/app/shells";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PendingLabel } from "@/components/ui/PendingLabel";
import { timeAgo } from "@/lib/format";
import { load, requireRole } from "@/lib/server";
import type { Queue } from "@/lib/types";
import s from "./admin.module.css";

export const metadata: Metadata = { title: "Verifikasi UMKM" };

const FILTERS = [
  ["pending", "Menunggu"],
  ["approved", "Disetujui"],
  ["rejected", "Ditolak"],
  ["all", "Semua"],
] as const;

/** Prototype "a-queue". */
export default async function AdminQueue({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const me = await requireRole("admin");
  const sp = await searchParams;
  const status = FILTERS.some(([k]) => k === sp.status) ? sp.status! : "pending";
  const q = (sp.q ?? "").slice(0, 80);
  const data = await load<Queue>(`/api/admin/verifications?status=${status}&q=${encodeURIComponent(q)}`);
  const c = data.counts;
  const href = (st: string) => `/admin?status=${st}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <AdminShell me={me} pending={c.pending}>
      <Page>
        <PageHead
          eyebrow="Admin"
          title="Verifikasi akun UMKM"
          action={
            <form className={s.search} action="/admin" role="search">
              <input type="hidden" name="status" value={status} />
              <Icon name="search" size={18} />
              <input name="q" defaultValue={q} placeholder="Cari usaha, NIK, atau NIB" aria-label="Cari pengajuan" />
            </form>
          }
        />

        <div className={s.stats}>
          <div className={s.stat} data-tone="warn">
            <span>Menunggu</span>
            <b>{c.pending}</b>
            <small>perlu ditinjau</small>
          </div>
          <div className={s.stat} data-tone="ok">
            <span>Disetujui</span>
            <b>{c.approved_week}</b>
            <small>7 hari terakhir</small>
          </div>
          <div className={s.stat} data-tone="danger">
            <span>Ditolak</span>
            <b>{c.rejected_week}</b>
            <small>7 hari terakhir</small>
          </div>
          <div className={s.stat}>
            <span>Rata-rata tinjau</span>
            <b>
              {c.avg_review_hours == null
                ? "–"
                : c.avg_review_hours < 1
                  ? `${Math.max(1, Math.round(c.avg_review_hours * 60))} mnt`
                  : `${c.avg_review_hours.toLocaleString("id-ID")} jam`}
            </b>
            <small>target ≤ 24 jam</small>
          </div>
        </div>

        <nav className={s.tabs} aria-label="Saring status">
          {FILTERS.map(([k, label]) => (
            <Link key={k} href={href(k)} className={s.tab} aria-current={status === k ? "page" : undefined}>
              <PendingLabel>{label}</PendingLabel>
              {k === "pending" && c.pending ? <span className={s.tabCount}>{c.pending}</span> : null}
            </Link>
          ))}
        </nav>

        {data.items.length ? (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Usaha</th>
                  <th scope="col">Pemilik</th>
                  <th scope="col">NIK / NIB</th>
                  <th scope="col">{status === "pending" ? "Dikirim" : "Diperbarui"}</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i.id}>
                    <td data-label="Usaha">
                      <div>
                        <b className={s.biz}>{i.business_name}</b>
                        <span className={s.sub}>{[i.sector, i.city].filter(Boolean).join(" · ") || "Profil usaha belum diisi"}</span>
                      </div>
                    </td>
                    <td data-label="Pemilik">
                      <div>{i.owner_name}</div>
                    </td>
                    <td data-label="NIK / NIB">
                      <div className={s.mono}>
                        {i.nik_masked}
                        <br />
                        {i.nib_masked}
                      </div>
                    </td>
                    <td data-label={status === "pending" ? "Dikirim" : "Diperbarui"}>
                      <div className={s.when}>{timeAgo(status === "pending" ? i.submitted_at : (i.reviewed_at ?? i.submitted_at))}</div>
                    </td>
                    <td data-label="Status">
                      <div>
                        <StatusPill status={i.status} />
                        {i.notes ? <span className={s.notes}>{i.notes} catatan</span> : null}
                      </div>
                    </td>
                    <td className={s.actionCell}>
                      <ButtonLink href={`/admin/verifikasi/${i.id}`} size="sm" variant={i.status === "pending" ? "primary" : "outline"}>
                        {i.status === "pending" ? "Tinjau" : "Lihat"}
                      </ButtonLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Card>
            {q ? (
              <Empty icon="search" title="Tidak ada hasil" action={<ButtonLink href={`/admin?status=${status}`} variant="outline">Hapus pencarian</ButtonLink>}>
                Tidak ada pengajuan yang cocok dengan &ldquo;{q}&rdquo;.
              </Empty>
            ) : (
              <Empty icon="check" title={status === "pending" ? "Antrean kosong" : "Belum ada pengajuan"}>
                {status === "pending" ? "Semua pengajuan sudah ditinjau." : "Belum ada pengajuan dengan status ini."}
              </Empty>
            )}
          </Card>
        )}
      </Page>
    </AdminShell>
  );
}
