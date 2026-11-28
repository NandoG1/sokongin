import type { Metadata } from "next";
import { Banner, Card, Grid, Page } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { ButtonLink } from "@/components/ui/Button";
import { initials, labelOf } from "@/lib/format";
import { getMeta, load, requireRole } from "@/lib/server";
import type { Onboarding, ProfileView } from "@/lib/types";
import s from "../../profile.module.css";
import { Meter } from "../parts";

export const metadata: Metadata = { title: "Pratinjau profil" };

const roleText = (r: string | null) => (r === "lead" ? "memimpin" : r === "contributor" ? "berkontribusi" : null);

/** Prototype "v-preview": the profile as a business owner sees it when the volunteer is
 * recommended. Skills the volunteer marked "Tidak tepat" are left out. Match scores depend
 * on a specific role, so they appear on the owner's recommendation page, not here. */
export default async function PreviewPage() {
  const me = await requireRole("volunteer");
  const [view, ob, meta] = await Promise.all([
    load<ProfileView>("/api/volunteer/profile-view"),
    load<Onboarding>("/api/volunteer/onboarding"),
    getMeta(),
  ]);
  const b = ob.basics;
  const line = [
    b.city,
    labelOf(meta.work_modes, b.work_mode)?.toLowerCase(),
    b.hours_per_week ? `${b.hours_per_week} jam/minggu` : null,
    b.languages.map((x) => labelOf(meta.languages, x)).join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
  const shown = view.skills.filter((x) => x.status === "evidenced" && x.user_confirmed !== false);
  const claimed = view.skills.filter((x) => x.status === "claimed");
  const quoteFor = (itemId: number) => view.skills.flatMap((x) => x.evidence).find((e) => e.item_id === itemId)?.quote;

  return (
    <VolunteerShell me={me}>
      <Page width="wide">
        <Banner tone="info" icon="user" title="Pratinjau" action={<ButtonLink href="/relawan/profil" size="sm" variant="outline">Kembali ke profil</ButtonLink>}>
          Beginilah pemilik usaha melihat profil Anda saat Anda direkomendasikan.
        </Banner>

        <Card pad="lg">
          <div className={s.heroWho}>
            <span className={s.avatar} aria-hidden="true">
              {initials(me.user.full_name)}
            </span>
            <div>
              <h1>{me.user.full_name}</h1>
              <p>{line}</p>
            </div>
          </div>
        </Card>

        <Grid cols="side">
          <Card title="Pengalaman & portofolio">
            {view.items.length ? (
              view.items.map((it) => {
                const q = quoteFor(it.id);
                const proves = [
                  it.skills.length ? `bisa ${it.skills.map((k) => k.toLowerCase()).join(", ")}` : null,
                  it.responsibilities.length ? `pernah ${it.responsibilities.map((r) => r.charAt(0).toLowerCase() + r.slice(1)).join("; ")}` : null,
                  it.type !== "certificate" && [it.context.domain, it.context.org_scale].filter(Boolean).length
                    ? `terbiasa dengan ${[it.context.domain, it.context.org_scale].filter(Boolean).join(", ").toLowerCase()}`
                    : null,
                ].filter(Boolean);
                return (
                  <div key={it.id} className={s.itemBlock}>
                    <div className={s.lensTitle}>
                      <b>{it.title}</b>
                      <span>{[it.year, roleText(it.role), it.issuer].filter(Boolean).join(" · ")}</span>
                    </div>
                    {q ? <p>&ldquo;{q}&rdquo;</p> : it.description ? <p>{it.description}</p> : null}
                    {proves.length ? (
                      <p className={s.proves}>
                        <b>Membuktikan:</b> {proves.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <p className={s.note}>Belum ada pengalaman atau proyek.</p>
            )}
          </Card>

          <div style={{ display: "grid", gap: 20 }}>
            <Card title="Keahlian">
              {shown.length || claimed.length ? (
                <div className={s.stackList}>
                  {shown.map((x) => (
                    <Meter key={x.skill_id} skill={x} />
                  ))}
                  {claimed.map((x) => (
                    <div key={x.skill_id} className={s.lensTitle}>
                      <span style={{ color: "var(--ink)", fontSize: 15 }}>{x.label}</span>
                      <span className={s.chipSoft}>Hanya diklaim</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={s.note}>Belum ada keahlian.</p>
              )}
            </Card>
            <Card title="Ingin berkembang di">
              {ob.goals.skills_to_learn.length ? (
                <div className={s.chips}>
                  {ob.goals.skills_to_learn.map((x) => (
                    <span key={x} className={s.chip}>
                      {labelOf(meta.skills, x)}
                    </span>
                  ))}
                </div>
              ) : null}
              {ob.goals.domains_of_interest.length ? (
                <p className={s.note}>Tertarik: {ob.goals.domains_of_interest.map((x) => labelOf(meta.sectors, x)?.toLowerCase()).join(", ")}</p>
              ) : null}
            </Card>
          </div>
        </Grid>
      </Page>
    </VolunteerShell>
  );
}
