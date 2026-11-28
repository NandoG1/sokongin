import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Empty, Page, PageHead } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { InvitationPill, ProjectStatusPill, ProjectTabs } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { LockedFeature } from "@/components/umkm/LockedFeature";
import { ButtonLink } from "@/components/ui/Button";
import { formatDate, timeAgo } from "@/lib/format";
import { load, requireUmkm } from "@/lib/server";
import type { InvitationRow, Project } from "@/lib/types";

export const metadata: Metadata = { title: "Undangan" };

/** Prototype "u-invites": invitations expire after 5 days so the team forms quickly; a decline
 * points straight back to the next candidates. */
export default async function InvitationsPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUmkm();
  if (me.umkm.verification !== "approved") return <LockedFeature me={me} title="Proyek saya" />;
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const { project: p, items } = await load<{ project: Project; items: InvitationRow[] }>(`/api/umkm/projects/${id}/invitations`);
  const teamDone = p.roles.every((r) => r.filled_by);

  return (
    <UmkmShell me={me}>
      <Page>
        <Link href={`/umkm/proyek/${p.id}`} className={s.small} style={{ textDecoration: "none" }}>
          ← {p.title ?? "Permintaan"}
        </Link>
        <PageHead title={p.title ?? "Permintaan bantuan"} action={<ProjectStatusPill status={p.status} teamDone={teamDone} />} />
        <ProjectTabs projectId={p.id} current="invites" invites={p.invitation_counts.sent} />
        {items.length ? (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Relawan</th>
                  <th>Peran</th>
                  <th>Dikirim</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <Link href={`/umkm/proyek/${p.id}/relawan/${i.volunteer_id}?peran=${i.role_id}`} style={{ fontWeight: 700, color: "var(--ink)" }}>
                        {i.volunteer_name}
                      </Link>
                      {i.volunteer_email ? (
                        <>
                          <br />
                          <a href={`mailto:${i.volunteer_email}`} className={s.small}>
                            {i.volunteer_email}
                          </a>
                        </>
                      ) : null}
                    </td>
                    <td>{i.role_name}</td>
                    <td className={s.small}>{timeAgo(i.created_at)}</td>
                    <td>
                      <InvitationPill status={i.status} />
                      <br />
                      <span className={s.small}>
                        {i.status === "sent"
                          ? `Kedaluwarsa ${formatDate(i.expires_at)}`
                          : i.status === "declined"
                            ? `"${i.decline_reason}"`
                            : i.status === "accepted" && i.response_note
                              ? `"${i.response_note}"`
                              : null}
                      </span>
                    </td>
                    <td>
                      {i.status === "declined" || i.status === "expired" ? (
                        <ButtonLink href={`/umkm/proyek/${p.id}/rekomendasi?peran=${i.role_id}`} size="sm" variant="outline">
                          Pilih lagi
                        </ButtonLink>
                      ) : i.status === "accepted" && i.volunteer_email ? (
                        <ButtonLink href={`mailto:${i.volunteer_email}`} size="sm" variant="outline" icon="mail">
                          Email
                        </ButtonLink>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Card>
            <Empty icon="inbox" title="Belum ada undangan" action={<ButtonLink href={`/umkm/proyek/${p.id}/rekomendasi`}>Lihat rekomendasi</ButtonLink>}>
              Undang relawan dari tab Rekomendasi relawan. Relawan punya waktu 5 hari untuk menjawab.
            </Empty>
          </Card>
        )}
      </Page>
    </UmkmShell>
  );
}
