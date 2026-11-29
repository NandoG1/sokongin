import type { Metadata } from "next";
import Link from "next/link";
import { Banner, Card, Empty, Page, PageHead, Pill } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { InvitationPill, ScoreRing } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { ButtonLink } from "@/components/ui/Button";
import { PendingLabel } from "@/components/ui/PendingLabel";
import { labelOf } from "@/lib/format";
import { getMeta, load, requireRole } from "@/lib/server";
import type { Opportunities } from "@/lib/types";
import { InterestButton } from "./VolunteerActions";

export const metadata: Metadata = { title: "Cari proyek" };

/** Prototype "v-explore": open roles ranked for this volunteer. */
export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ belajar?: string }> }) {
  const me = await requireRole("volunteer");
  const { belajar } = await searchParams;
  const learnOnly = belajar === "1";
  const [data, meta] = await Promise.all([load<Opportunities>(`/api/volunteer/opportunities${learnOnly ? "?belajar=true" : ""}`), getMeta()]);

  return (
    <VolunteerShell me={me} invites={data.invites_waiting}>
      <Page width="mid">
        <PageHead title="Cari proyek" sub="Peran dari UMKM terverifikasi yang sedang mencari relawan, diurutkan dari yang paling cocok dengan Anda." />
        <nav className={s.tabs} aria-label="Saring proyek">
          <Link href="/relawan/proyek" className={s.tab} aria-current={!learnOnly ? "page" : undefined}>
            <PendingLabel>Paling cocok dulu</PendingLabel>
          </Link>
          <Link href="/relawan/proyek?belajar=1" className={s.tab} aria-current={learnOnly ? "page" : undefined}>
            <PendingLabel>Melatih keahlian yang ingin saya pelajari</PendingLabel>
          </Link>
        </nav>

        {!data.profile_ready ? (
          <Banner tone="warn" icon="user" title="Lengkapi profil dulu" action={<ButtonLink href="/relawan/onboarding" size="sm">Lanjutkan profil</ButtonLink>}>
            Kami mencocokkan proyek dari pengalaman, keahlian, dan tujuan Anda. Setelah profil lengkap, proyek yang cocok muncul di sini.
          </Banner>
        ) : null}

        {data.items.length ? (
          <div className={s.list}>
            {data.items.map((o) => (
              <Card key={o.role_id}>
                <div className={s.cand} style={{ gridTemplateColumns: "minmax(0, 1fr) auto" }}>
                  <div className={s.candBody}>
                    <div className={s.candHead}>
                      <h3>
                        <Link href={`/relawan/proyek/${o.role_id}`}>{o.role_name}</Link>
                      </h3>
                      {o.invitation ? <InvitationPill status={o.invitation.status} /> : null}
                      <Pill tone="ok" icon="shield">
                        UMKM terverifikasi
                      </Pill>
                    </div>
                    <p className={s.meta}>
                      {[o.business, o.sector, o.city, labelOf(meta.work_modes, o.work_mode)?.toLowerCase(), labelOf(meta.durations, o.duration)?.toLowerCase(), `${o.hours_per_week} jam/minggu`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {o.practice.length ? (
                      <p>
                        <Pill tone="info">Anda akan berlatih: {o.practice.join(", ")}</Pill>
                      </p>
                    ) : null}
                    <p className={s.small}>
                      {o.why_you ? (
                        <>
                          <b>Kenapa Anda:</b> {o.why_skill} dari &ldquo;{o.why_you}&rdquo;
                        </>
                      ) : (
                        <>
                          <b>Keahlian dibutuhkan:</b> {o.skills.join(", ")}
                        </>
                      )}
                    </p>
                    <div className={s.actions}>
                      <ButtonLink href={`/relawan/proyek/${o.role_id}`} size="sm" variant="outline">
                        Lihat
                      </ButtonLink>
                      {o.invitation?.status === "sent" ? (
                        <ButtonLink href={`/relawan/proyek/${o.role_id}`} size="sm">
                          Jawab undangan
                        </ButtonLink>
                      ) : !o.invitation ? (
                        <InterestButton roleId={o.role_id} interested={o.interested} />
                      ) : null}
                    </div>
                  </div>
                  <div className={s.score}>
                    <ScoreRing value={o.h} size={56} />
                    <span>{o.tag}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : data.profile_ready ? (
          <Card>
            <Empty icon="search" title={learnOnly ? "Belum ada proyek yang melatih keahlian incaran Anda" : "Belum ada proyek yang cocok"}>
              {learnOnly
                ? "Coba lihat semua proyek, atau tambahkan keahlian yang ingin dipelajari di profil Anda."
                : "Proyek muncul di sini begitu UMKM terverifikasi mempublikasikan permintaan yang sesuai dengan cara kerja dan waktu Anda."}
            </Empty>
          </Card>
        ) : null}
      </Page>
    </VolunteerShell>
  );
}
