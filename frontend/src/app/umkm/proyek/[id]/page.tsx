import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Banner, Card, Grid, KeyValue, Page, PageHead, Pill, Timeline, type TimelineStep } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { ProjectStatusPill, ProjectTabs, REQUEST_STEPS } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { LockedFeature } from "@/components/umkm/LockedFeature";
import { ButtonLink } from "@/components/ui/Button";
import { Steps } from "@/components/ui/Steps";
import { formatDate, labelOf } from "@/lib/format";
import { getMeta, load, requireUmkm } from "@/lib/server";
import type { Project } from "@/lib/types";
import { CloseRequest } from "./CloseRequest";
import { QuestionsForm } from "./QuestionsForm";
import { RequestProgress } from "./RequestProgress";
import { ReviewWizard } from "./ReviewWizard";

export const metadata: Metadata = { title: "Permintaan bantuan" };

/** One help request through its life: AI reading (r-analyze), questions (r2), review (r3–r5),
 * then the project summary (u-proj) once published. */
export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUmkm();
  if (me.umkm.verification !== "approved") return <LockedFeature me={me} title="Proyek saya" />;
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [p, meta] = await Promise.all([load<Project>(`/api/umkm/projects/${id}`), getMeta()]);

  if (p.status === "analyzing" || p.status === "deriving" || p.status === "failed") {
    return (
      <UmkmShell me={me}>
        <Page width="narrow">
          <Steps steps={REQUEST_STEPS} current={p.stage >= 3 ? 2 : 0} />
          <RequestProgress initial={p} />
        </Page>
      </UmkmShell>
    );
  }
  if (p.status === "questions") {
    return (
      <UmkmShell me={me}>
        <Page width="narrow">
          <Steps steps={REQUEST_STEPS} current={1} />
          <QuestionsForm project={p} />
        </Page>
      </UmkmShell>
    );
  }
  if (p.status === "review") {
    return (
      <UmkmShell me={me}>
        <Page width="mid">
          <ReviewWizard initial={p} meta={meta} />
        </Page>
      </UmkmShell>
    );
  }

  // published / closed: prototype u-proj
  const filled = p.roles.filter((r) => r.filled_by).length;
  const teamDone = filled === p.roles.length;
  const anyInvite = Object.values(p.invitation_counts).some(Boolean);
  const steps: TimelineStep[] = [
    { title: "Permintaan dipublikasikan", sub: p.published_at ? formatDate(p.published_at) : "", state: "done" },
    { title: "Rekomendasi siap", sub: "Dihitung ulang setiap kali Anda membukanya", state: "done" },
    { title: "Undangan dikirim", sub: anyInvite ? `${p.invitation_counts.sent} menunggu jawaban` : "Undang relawan dari tab Rekomendasi", state: anyInvite ? "done" : "current" },
    { title: "Tim lengkap", sub: `${filled} dari ${p.roles.length} peran terisi`, state: teamDone ? "done" : anyInvite ? "current" : "todo" },
    { title: "Mulai bekerja sama", sub: "Hubungi relawan lewat email yang dibagikan setelah mereka menerima", state: teamDone ? "current" : "todo" },
  ];

  return (
    <UmkmShell me={me}>
      <Page>
        <Link href="/umkm/proyek" className={s.small} style={{ textDecoration: "none" }}>
          ← Proyek saya
        </Link>
        <PageHead
          title={p.title ?? "Permintaan bantuan"}
          sub={`${labelOf(meta.project_types, p.project_type)} · ${p.roles.length} relawan · ${labelOf(meta.durations, p.duration)?.toLowerCase()}`}
          action={<ProjectStatusPill status={p.status} teamDone={teamDone} />}
        />
        <ProjectTabs projectId={p.id} current="summary" invites={p.invitation_counts.sent} />
        {p.status === "closed" ? (
          <Banner tone="info" icon="info" title="Permintaan ini sudah ditutup">
            Rekomendasi tidak diperbarui lagi dan undangan yang belum dijawab sudah ditutup.
          </Banner>
        ) : null}

        <Grid cols="side">
          <div className={s.list}>
            <Card title="Peran">
              <div className={s.divided} style={{ display: "grid", gap: 14 }}>
                {p.roles.map((r) => (
                  <div key={r.id} className={s.between}>
                    <div>
                      <b>{r.name}</b>
                      <p className={s.small}>
                        {r.filled_by ? (
                          <>
                            Diisi <b>{r.filled_by.name}</b> · <a href={`mailto:${r.filled_by.email}`}>{r.filled_by.email}</a>
                          </>
                        ) : r.invites_pending ? (
                          `${r.invites_pending} undangan menunggu jawaban`
                        ) : (
                          "Belum terisi"
                        )}
                      </p>
                    </div>
                    {r.filled_by ? (
                      <Pill tone="ok" icon="check">
                        Terisi
                      </Pill>
                    ) : (
                      <ButtonLink href={`/umkm/proyek/${p.id}/rekomendasi?peran=${r.id}`} size="sm" variant="outline">
                        Lihat rekomendasi
                      </ButtonLink>
                    )}
                  </div>
                ))}
              </div>
            </Card>
            <Card title="Kebutuhan Anda">
              <div className={s.needs}>
                {p.needs.map((n) => (
                  <div key={n.code} className={s.need}>
                    <span className={s.nid}>{n.code}</span>
                    <span>
                      <b>{n.text}</b>
                    </span>
                  </div>
                ))}
              </div>
            </Card>
            <Card title="Yang dilihat relawan">
              <KeyValue
                rows={[
                  ["Praktik", p.opportunity.practice.join(", ") || null],
                  ["Dampak", p.opportunity.impact || null],
                  ["Hasil", p.opportunity.outputs?.join(", ") || null],
                  ["Cara kerja", labelOf(meta.work_modes, p.work_mode)],
                ]}
              />
            </Card>
          </div>
          <div className={s.list}>
            <Card title="Progres">
              <Timeline steps={steps} />
            </Card>
            {p.status === "published" ? <CloseRequest projectId={p.id} /> : null}
          </div>
        </Grid>
      </Page>
    </UmkmShell>
  );
}
