import type { Metadata } from "next";
import Link from "next/link";
import { Card, Empty, Page, PageHead, Pill } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { ProjectStatusPill } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { LockedFeature } from "@/components/umkm/LockedFeature";
import { ButtonLink } from "@/components/ui/Button";
import { formatDate, labelOf } from "@/lib/format";
import { getMeta, load, requireUmkm } from "@/lib/server";
import type { ProjectList, ProjectListItem } from "@/lib/types";

export const metadata: Metadata = { title: "Proyek saya" };

function href(p: ProjectListItem) {
  return p.status === "published" && !p.roles.every((r) => r.filled_by) ? `/umkm/proyek/${p.id}/rekomendasi` : `/umkm/proyek/${p.id}`;
}

export default async function ProjectsPage() {
  const me = await requireUmkm();
  if (me.umkm.verification !== "approved") return <LockedFeature me={me} title="Proyek saya" />;
  const [{ items }, meta] = await Promise.all([load<ProjectList>("/api/umkm/projects"), getMeta()]);

  return (
    <UmkmShell me={me}>
      <Page width="mid">
        <PageHead
          title="Proyek saya"
          sub="Semua permintaan bantuan Anda, dari yang masih dibaca AI sampai yang timnya sudah lengkap."
          action={
            <ButtonLink href="/umkm/permintaan" icon="plus">
              Permintaan baru
            </ButtonLink>
          }
        />
        {items.length ? (
          <div className={s.list}>
            {items.map((p) => {
              const teamDone = p.roles.length > 0 && p.roles.every((r) => r.filled_by);
              return (
                <Link key={p.id} href={href(p)} className={s.rowLink}>
                  <div className={s.rowHead}>
                    <h3>{p.title ?? "Permintaan sedang dibaca…"}</h3>
                    <ProjectStatusPill status={p.status} teamDone={teamDone} />
                  </div>
                  <p className={s.small}>
                    {labelOf(meta.project_types, p.project_type)} · {p.team_size} relawan · {labelOf(meta.durations, p.duration)?.toLowerCase()} ·{" "}
                    {p.published_at ? `dipublikasikan ${formatDate(p.published_at)}` : `dibuat ${formatDate(p.created_at)}`}
                  </p>
                  {p.roles.length ? (
                    <div className={s.pills}>
                      {p.roles.map((r) => (
                        <Pill key={r.id} tone={r.filled_by ? "ok" : "neutral"} icon={r.filled_by ? "check" : undefined}>
                          {r.name}: {r.filled_by ? r.filled_by.name.split(" ")[0] : r.invites_pending ? `${r.invites_pending} undangan menunggu` : "belum terisi"}
                        </Pill>
                      ))}
                    </div>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ) : (
          <Card>
            <Empty icon="briefcase" title="Belum ada proyek" action={<ButtonLink href="/umkm/permintaan">Ceritakan masalah</ButtonLink>}>
              Buat permintaan bantuan dulu. Setelah dipublikasikan, rekomendasi relawan muncul di sini.
            </Empty>
          </Card>
        )}
      </Page>
    </UmkmShell>
  );
}
