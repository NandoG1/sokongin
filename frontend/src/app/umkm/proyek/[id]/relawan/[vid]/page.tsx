import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Grid, Page, Pill } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { Chain, FacetBlock, InvitationPill, inviteMessage, ScoreRing } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { LockedFeature } from "@/components/umkm/LockedFeature";
import { initials, labelOf } from "@/lib/format";
import { getMeta, load, requireUmkm } from "@/lib/server";
import type { Project, VolunteerForUmkm } from "@/lib/types";
import p from "@/app/relawan/profile.module.css";
import { Meter } from "@/app/relawan/profil/parts";
import { CandidateActions } from "../../rekomendasi/CandidateActions";

export const metadata: Metadata = { title: "Profil relawan" };

const roleText = (r: string | null) => (r === "lead" ? "memimpin" : r === "contributor" ? "berkontribusi" : null);

/** Prototype "u-vol": one experience proves three things (skill, similar task, similar business). */
export default async function VolunteerForOwnerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; vid: string }>;
  searchParams: Promise<{ peran?: string }>;
}) {
  const me = await requireUmkm();
  if (me.umkm.verification !== "approved") return <LockedFeature me={me} title="Profil relawan" />;
  const [{ id, vid }, { peran }] = await Promise.all([params, searchParams]);
  if (!/^\d+$/.test(id) || !/^\d+$/.test(vid)) notFound();
  const q = peran && /^\d+$/.test(peran) ? `?role_id=${peran}` : "";
  const [v, project, meta] = await Promise.all([
    load<VolunteerForUmkm>(`/api/umkm/projects/${id}/volunteers/${vid}${q}`),
    load<Project>(`/api/umkm/projects/${id}`),
    getMeta(),
  ]);
  const sc = v.score;
  const shown = v.skills.filter((x) => x.status === "evidenced" && x.user_confirmed !== false);
  const claimed = v.skills.filter((x) => x.status === "claimed");
  const quoteFor = (itemId: number) => v.skills.flatMap((x) => x.evidence).find((e) => e.item_id === itemId)?.quote;
  const role = project.roles.find((r) => r.id === v.role.id)!;

  return (
    <UmkmShell me={me}>
      <Page>
        <Link href={`/umkm/proyek/${id}/rekomendasi?peran=${v.role.id}`} className={s.small} style={{ textDecoration: "none" }}>
          ← Kembali ke rekomendasi
        </Link>
        <Card pad="lg">
          <div className={s.cand}>
            <span className={s.avatarLg} aria-hidden="true">
              {initials(v.name)}
            </span>
            <div className={s.candBody}>
              <div className={s.candHead}>
                <h1 style={{ fontSize: "clamp(24px, 3vw, 30px)", fontWeight: 800 }}>{v.name}</h1>
                {v.invitation ? <InvitationPill status={v.invitation.status} /> : null}
              </div>
              <p className={s.meta}>
                {[v.city, labelOf(meta.work_modes, v.work_mode)?.toLowerCase(), v.hours_per_week ? `${v.hours_per_week} jam/minggu` : null, v.languages.join(", ")]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {v.email ? (
                <p className={s.small}>
                  Kontak: <a href={`mailto:${v.email}`}>{v.email}</a>
                </p>
              ) : null}
              <CandidateActions
                projectId={project.id}
                roleId={v.role.id}
                roleName={v.role.name}
                volunteer={{ id: v.volunteer_id, name: v.name }}
                canInvite={!v.invitation && !v.role_filled && v.project_status === "published" && !sc?.filter}
                canHide={false}
                message={inviteMessage(project, v.role.name, { name: v.name, chain: sc?.chain ?? null })}
                hours={role.hours_per_week}
                duration={labelOf(meta.durations, project.duration) ?? ""}
                start={labelOf(meta.start_prefs, project.start_pref) ?? ""}
                reasons={meta.hide_reasons}
                onProfile
              />
            </div>
            {sc ? (
              <div className={s.score}>
                <ScoreRing value={sc.h} size={72} />
                <span>
                  {sc.tag} · {v.role.name}
                </span>
              </div>
            ) : null}
          </div>
          {sc ? <FacetBlock facets={sc.facets} suv={sc.suv} svu={sc.svu} goalText={sc.goal_text} /> : null}
          {sc?.chain ? <Chain steps={sc.chain} /> : null}
          {sc ? (
            <p className={s.small}>
              <b>Celah:</b> {sc.gap}
            </p>
          ) : null}
        </Card>

        <Grid cols="side">
          <Card title="Pengalaman & portofolio">
            {v.items.length ? (
              v.items.map((it) => {
                const quote = quoteFor(it.id);
                const proves = [
                  it.skills.length ? `bisa ${it.skills.map((k) => k.toLowerCase()).join(", ")}` : null,
                  it.responsibilities.length ? `pernah ${it.responsibilities.map((r) => r.charAt(0).toLowerCase() + r.slice(1)).join("; ")}` : null,
                  it.type !== "certificate" && [it.context.domain, it.context.org_scale].filter(Boolean).length
                    ? `terbiasa dengan ${[it.context.domain, it.context.org_scale].filter(Boolean).join(", ").toLowerCase()}`
                    : null,
                ].filter(Boolean);
                return (
                  <div key={it.id} className={p.itemBlock}>
                    <div className={p.lensTitle}>
                      <b>{it.title}</b>
                      <span>{[it.year, roleText(it.role), it.issuer].filter(Boolean).join(" · ")}</span>
                    </div>
                    {quote ? <p>&ldquo;{quote}&rdquo;</p> : it.description ? <p>{it.description}</p> : null}
                    {proves.length ? (
                      <p className={p.proves}>
                        <b>Membuktikan:</b> {proves.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <p className={p.note}>Belum ada pengalaman atau proyek.</p>
            )}
          </Card>
          <div className={s.list}>
            <Card title="Keahlian">
              <div className={p.stackList}>
                {shown.map((x) => (
                  <Meter key={x.skill_id} skill={x} />
                ))}
                {claimed.map((x) => (
                  <div key={x.skill_id} className={p.lensTitle}>
                    <span style={{ color: "var(--ink)", fontSize: 15 }}>{x.label}</span>
                    <span className={p.chipSoft}>Hanya diklaim</span>
                  </div>
                ))}
                {!shown.length && !claimed.length ? <p className={p.note}>Belum ada keahlian.</p> : null}
              </div>
            </Card>
            <Card title="Ingin berkembang di">
              {v.goals.target_role ? <p className={s.small}>Tujuan: {v.goals.target_role}</p> : null}
              {v.goals.skills_to_learn.length ? (
                <div className={s.pills}>
                  {v.goals.skills_to_learn.map((x) => (
                    <Pill key={x} tone="info">
                      {x}
                    </Pill>
                  ))}
                </div>
              ) : null}
              {v.goals.domains.length ? <p className={s.small}>Tertarik: {v.goals.domains.join(", ").toLowerCase()}</p> : null}
            </Card>
          </div>
        </Grid>
      </Page>
    </UmkmShell>
  );
}
