import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Banner, Card, Empty, Page, PageHead, Pill } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { Chain, FacetBlock, InvitationPill, inviteMessage, ProjectStatusPill, ProjectTabs, ScoreRing } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { LockedFeature } from "@/components/umkm/LockedFeature";
import { ButtonLink } from "@/components/ui/Button";
import { PendingLabel } from "@/components/ui/PendingLabel";
import { firstName, initials, labelOf } from "@/lib/format";
import { getMeta, load, requireUmkm } from "@/lib/server";
import type { Project, Recommendations } from "@/lib/types";
import { CandidateActions, InviteTeam } from "./CandidateActions";

export const metadata: Metadata = { title: "Rekomendasi relawan" };

/** Prototype "u-rec": per role, two-way scores (can + wants), the reason chain and gaps. */
export default async function RecommendationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ peran?: string }>;
}) {
  const me = await requireUmkm();
  if (me.umkm.verification !== "approved") return <LockedFeature me={me} title="Rekomendasi relawan" />;
  const [{ id }, { peran }] = await Promise.all([params, searchParams]);
  if (!/^\d+$/.test(id)) notFound();
  const project = await load<Project>(`/api/umkm/projects/${id}`);
  if (project.status !== "published" && project.status !== "closed") {
    return (
      <UmkmShell me={me}>
        <Page width="mid">
          <Card>
            <Empty icon="briefcase" title="Rekomendasi muncul setelah permintaan dipublikasikan" action={<ButtonLink href={`/umkm/proyek/${id}`}>Lanjutkan permintaan</ButtonLink>} />
          </Card>
        </Page>
      </UmkmShell>
    );
  }
  const roleParam = peran && /^\d+$/.test(peran) ? `?role_id=${peran}` : "";
  const [rec, meta] = await Promise.all([load<Recommendations>(`/api/umkm/projects/${id}/recommendations${roleParam}`), getMeta()]);
  const p = rec.project;
  const role = p.roles.find((r) => r.id === rec.role_id)!;
  const teamDone = p.roles.every((r) => r.filled_by);
  const declined = rec.candidates.find((c) => c.invitation?.status === "declined" && !role.filled_by);

  return (
    <UmkmShell me={me}>
      <Page>
        <Link href={`/umkm/proyek/${p.id}`} className={s.small} style={{ textDecoration: "none" }}>
          ← {p.title ?? "Permintaan"}
        </Link>
        <PageHead title={p.title ?? "Permintaan bantuan"} action={<ProjectStatusPill status={p.status} teamDone={teamDone} />} />
        <ProjectTabs projectId={p.id} current="recs" invites={p.invitation_counts.sent} />

        {p.roles.length > 1 ? (
          <nav className={s.tabs} aria-label="Pilih peran">
            {p.roles.map((r) => (
              <Link key={r.id} href={`/umkm/proyek/${p.id}/rekomendasi?peran=${r.id}`} className={s.tab} aria-current={r.id === role.id ? "page" : undefined}>
                <PendingLabel>
                  {r.filled_by ? "✓ " : ""}
                  {r.name}
                </PendingLabel>
              </Link>
            ))}
          </nav>
        ) : null}

        {rec.team ? (
          <Card tone="flat">
            <div className={s.between}>
              <div style={{ flex: "1 1 260px" }}>
                <h2 style={{ fontSize: 17, fontWeight: 800 }}>Saran tim</h2>
                <p className={s.small}>
                  {rec.team.members.map((m) => `${firstName(m.name)} (${m.role_name})`).join(" + ")} menutup {rec.team.must_covered} dari{" "}
                  {rec.team.must_total} keahlian wajib
                  {rec.team.nice_total ? ` dan ${rec.team.nice_covered} dari ${rec.team.nice_total} keahlian tambahan` : ""}.
                </p>
              </div>
              <InviteTeam
                projectId={p.id}
                members={rec.team.members.map((m) => ({
                  ...m,
                  message: `Halo ${firstName(m.name)}, saya sedang mencari relawan untuk peran ${m.role_name}. Profil Anda terlihat pas. Mau bantu?`,
                }))}
              />
            </div>
          </Card>
        ) : null}

        {role.filled_by ? (
          <Banner tone="ok" icon="check" title={`${role.filled_by.name} mengisi peran ini.`}>
            Hubungi lewat <a href={`mailto:${role.filled_by.email}`}>{role.filled_by.email}</a>. Kandidat lain disimpan sebagai cadangan.
          </Banner>
        ) : null}
        {declined ? (
          <Banner tone="warn" icon="alert" title={`${declined.name} menolak: "${declined.invitation?.decline_reason}"`}>
            Kandidat berikutnya ada di bawah. Undang yang lain supaya tim tetap bergerak.
          </Banner>
        ) : null}

        {rec.candidates.length ? (
          <div className={s.list}>
            {rec.candidates.map((c, i) => (
              <Card key={c.volunteer_id} tone={i === 0 && !c.invitation && !role.filled_by ? "highlight" : undefined}>
                <div className={s.cand}>
                  <span className={s.avatar} aria-hidden="true">
                    {initials(c.name)}
                  </span>
                  <div className={s.candBody}>
                    <div className={s.candHead}>
                      <span className={s.rank}>#{i + 1}</span>
                      <h3>
                        <Link href={`/umkm/proyek/${p.id}/relawan/${c.volunteer_id}?peran=${role.id}`}>{c.name}</Link>
                      </h3>
                      {c.invitation ? <InvitationPill status={c.invitation.status} /> : null}
                      {c.interested && !c.invitation ? (
                        <Pill tone="info" icon="heart">
                          Tertarik
                        </Pill>
                      ) : null}
                    </div>
                    <p className={s.meta}>
                      {[c.city, labelOf(meta.work_modes, c.work_mode)?.toLowerCase(), c.hours_per_week ? `${c.hours_per_week} jam/minggu tersedia` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <FacetBlock facets={c.facets} suv={c.suv} svu={c.svu} goalText={c.goal_text} />
                    {c.chain ? <Chain steps={c.chain} /> : null}
                    <p className={s.small}>
                      <b>Celah:</b> {c.gap}
                    </p>
                    {c.invitation?.status === "declined" && c.invitation.response_note ? <p className={s.small}>&ldquo;{c.invitation.response_note}&rdquo;</p> : null}
                    <CandidateActions
                      projectId={p.id}
                      roleId={role.id}
                      roleName={role.name}
                      volunteer={{ id: c.volunteer_id, name: c.name }}
                      canInvite={!c.invitation && !role.filled_by && p.status === "published"}
                      canHide={!c.invitation}
                      message={inviteMessage(p, role.name, c)}
                      hours={role.hours_per_week}
                      duration={labelOf(meta.durations, p.duration) ?? ""}
                      start={labelOf(meta.start_prefs, p.start_pref) ?? ""}
                      reasons={rec.hide_reasons}
                    />
                  </div>
                  <div className={s.score}>
                    <ScoreRing value={c.h} />
                    <span>{c.tag}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <Empty icon="search" title="Belum ada relawan yang cocok untuk peran ini">
              {rec.counts.checked
                ? `${rec.counts.checked} relawan diperiksa: ${rec.counts.eligible} tersedia untuk cara kerja dan waktunya, ${rec.counts.gate_passed} punya minimal separuh keahlian wajib.`
                : "Belum ada relawan dengan profil lengkap."}{" "}
              Rekomendasi dihitung ulang setiap kali halaman ini dibuka, jadi relawan baru akan langsung muncul.
            </Empty>
          </Card>
        )}

        <p className={s.small}>
          {rec.counts.checked} relawan diperiksa, {rec.counts.gate_passed} cocok untuk peran ini
          {rec.counts.hidden ? `, ${rec.counts.hidden} Anda sembunyikan` : ""}. Skor 0–100 adalah rata-rata harmonik antara &ldquo;cocok dengan
          kebutuhan&rdquo; dan &ldquo;minat relawan&rdquo;, jadi keduanya harus tinggi.
          {rec.weights.method === "subjective+ewm" ? " Bobot keahlian/tugas/usaha/waktu disesuaikan dengan sebaran kandidat (EWM)." : ""}
        </p>
      </Page>
    </UmkmShell>
  );
}
