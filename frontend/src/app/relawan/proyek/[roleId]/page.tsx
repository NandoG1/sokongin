import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Banner, Card, Grid, KeyValue, Page, Pill } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { ScoreRing } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { ButtonLink } from "@/components/ui/Button";
import { formatDate, initials, labelOf } from "@/lib/format";
import { getMeta, load, requireRole } from "@/lib/server";
import type { OpportunityDetail } from "@/lib/types";
import { InterestButton, InvitationActions } from "../VolunteerActions";

export const metadata: Metadata = { title: "Detail proyek" };

function MineBadge({ mine }: { mine: OpportunityDetail["skills"][number]["mine"] }) {
  if (mine.status === "evidenced")
    return (
      <Pill tone="ok" icon="check">
        Terbukti{mine.level ? ` (${mine.level.toLowerCase()})` : ""}
      </Pill>
    );
  if (mine.status === "claimed") return <Pill>Hanya diklaim</Pill>;
  if (mine.status === "learning") return <Pill tone="info">Ada di daftar belajar Anda</Pill>;
  return <Pill tone="warn">Belum ada bukti</Pill>;
}

/** Prototype "v-opp": what the work is, required skills vs mine, what I gain, the invitation. */
export default async function OpportunityPage({ params }: { params: Promise<{ roleId: string }> }) {
  const me = await requireRole("volunteer");
  const { roleId } = await params;
  if (!/^\d+$/.test(roleId)) notFound();
  const [o, meta] = await Promise.all([load<OpportunityDetail>(`/api/volunteer/opportunities/${roleId}`), getMeta()]);
  const inv = o.invitation;
  const teammates = o.other_roles.filter((r) => r.filled_by).map((r) => r.filled_by as string);

  return (
    <VolunteerShell me={me}>
      <Page>
        <Link href={inv ? "/relawan/undangan" : "/relawan/proyek"} className={s.small} style={{ textDecoration: "none" }}>
          ← {inv ? "Undangan" : "Cari proyek"}
        </Link>

        {inv?.status === "sent" ? (
          <Banner
            tone="info"
            icon="mail"
            title={`${o.business} mengundang Anda`}
            action={
              <InvitationActions
                invitationId={inv.id}
                business={o.business}
                roleName={o.role_name}
                hours={o.hours_per_week}
                duration={labelOf(meta.durations, o.duration) ?? ""}
                teammates={teammates}
                reasons={o.decline_reasons}
              />
            }
          >
            {inv.message ? <>&ldquo;{inv.message}&rdquo; · </> : null}jawab sebelum {formatDate(inv.expires_at)}
          </Banner>
        ) : inv?.status === "accepted" ? (
          <Banner tone="ok" icon="check" title="Anda sudah bergabung">
            Hubungi {o.owner?.name} di <a href={`mailto:${o.owner?.email}`}>{o.owner?.email}</a> untuk mulai bekerja sama.
          </Banner>
        ) : inv?.status === "declined" ? (
          <Banner tone="danger" icon="close" title="Anda menolak undangan ini">
            Terima kasih atas alasannya. Kami pakai untuk mencarikan proyek yang lebih cocok.
          </Banner>
        ) : inv?.status === "expired" ? (
          <Banner tone="warn" icon="clock" title="Undangan ini sudah kedaluwarsa">
            Undangan tidak dijawab dalam 5 hari, jadi pemilik usaha mencari relawan lain.
          </Banner>
        ) : inv?.status === "withdrawn" || o.role_filled ? (
          <Banner tone="info" icon="info" title="Peran ini sudah terisi">
            Relawan lain sudah bergabung untuk peran ini.
          </Banner>
        ) : null}

        <Card pad="lg">
          <div className={s.cand}>
            <span className={s.avatarLg} style={{ background: "var(--mint-100)", color: "var(--teal-800)" }} aria-hidden="true">
              {initials(o.business)}
            </span>
            <div className={s.candBody}>
              <div className={s.candHead}>
                <h1 style={{ fontSize: "clamp(22px, 3vw, 28px)", fontWeight: 800 }}>
                  {o.role_name} · {o.business}
                </h1>
                <Pill tone="ok" icon="shield">
                  UMKM terverifikasi NIK &amp; NIB
                </Pill>
              </div>
              <p className={s.meta}>
                {[o.sector, o.city, labelOf(meta.work_modes, o.work_mode)?.toLowerCase(), labelOf(meta.project_types, o.project_type)?.toLowerCase(), labelOf(meta.durations, o.duration)?.toLowerCase(), `~${o.hours_per_week} jam/minggu`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p>{o.about}</p>
              {!inv && !o.role_filled ? (
                <div className={s.actions}>
                  <InterestButton roleId={o.role_id} interested={o.interested} />
                </div>
              ) : null}
            </div>
            <div className={s.score}>
              <ScoreRing value={o.score.h} />
              <span>{o.score.tag}</span>
            </div>
          </div>
        </Card>

        <Grid cols="side">
          <div className={s.list}>
            <Card title="Yang akan Anda kerjakan">
              <div className={s.tasks}>
                {o.tasks.map((t) => (
                  <div key={t.code} className={s.task}>
                    <span>{t.code}</span>
                    <span>{t.text}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card title="Keahlian dibutuhkan vs Anda">
              <div className={s.divided} style={{ display: "grid", gap: 12 }}>
                {o.skills.map((k) => (
                  <div key={k.label} className={s.between}>
                    <span>
                      {k.label} · <span className={s.small}>{k.priority === "must_have" ? "wajib" : "bagus jika ada"}</span>
                      {k.mine.evidence ? <span className={s.small}> · dari &ldquo;{k.mine.evidence}&rdquo;</span> : null}
                    </span>
                    <MineBadge mine={k.mine} />
                  </div>
                ))}
                {o.other_roles.map((r) => (
                  <div key={r.name} className={s.between}>
                    <span className={s.small}>Peran lain: {r.name}</span>
                    <span className={s.small}>
                      {r.filled_by ? `ditangani ${r.filled_by}` : "masih dicari"}
                      {r.email ? (
                        <>
                          {" "}
                          · <a href={`mailto:${r.email}`}>{r.email}</a>
                        </>
                      ) : null}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <div className={s.list}>
            <Card title="Yang Anda dapat">
              <KeyValue
                rows={[
                  ["Praktik", o.gain.practice.length ? `${o.gain.practice.join(", ")} (ada di daftar belajar Anda)` : o.gain.all_skills.join(", ")],
                  ["Dampak", o.gain.impact || null],
                  ["Hasil", o.gain.outputs.join(", ") || null],
                  ["Kondisi", [o.context.org_scale, o.context.end_user, ...o.context.constraints].filter(Boolean).join(", ") || null],
                ]}
              />
            </Card>
            <Card tone="flat" title="Kenapa kami pikir Anda akan suka">
              <p className={s.small}>{o.goal_text}</p>
              {o.score.chain ? (
                <p className={s.small}>
                  <b>Bukti dari profil Anda:</b> {o.score.chain.slice(1).join(" → ")}
                </p>
              ) : null}
            </Card>
            {!inv ? (
              <ButtonLink href="/relawan/proyek" variant="ghost" icon="arrowLeft">
                Proyek lain
              </ButtonLink>
            ) : null}
          </div>
        </Grid>
      </Page>
    </VolunteerShell>
  );
}
