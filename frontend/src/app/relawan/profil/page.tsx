import type { Metadata } from "next";
import Link from "next/link";
import { Card, Empty, KeyValue, Page } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { ButtonLink } from "@/components/ui/Button";
import { PendingLabel } from "@/components/ui/PendingLabel";
import { formatDate, initials, labelOf } from "@/lib/format";
import { getMeta, load, requireRole } from "@/lib/server";
import type { Onboarding, ProfileItem, ProfileView } from "@/lib/types";
import { ItemLenses } from "../konfirmasi/SkillConfirm";
import s from "../profile.module.css";
import { AnalysisBanner, Meter } from "./parts";

export const metadata: Metadata = { title: "Profil saya" };

const TABS = [
  ["keahlian", "Keahlian"],
  ["pengalaman", "Pengalaman"],
  ["portofolio", "Portofolio"],
  ["tujuan", "Tujuan"],
  ["ketersediaan", "Ketersediaan"],
] as const;
type Tab = (typeof TABS)[number][0];

/** Prototype "v-profile". */
export default async function VolunteerProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireRole("volunteer");
  const [{ tab: rawTab }, view, ob, meta] = await Promise.all([
    searchParams,
    load<ProfileView>("/api/volunteer/profile-view"),
    load<Onboarding>("/api/volunteer/onboarding"),
    getMeta(),
  ]);
  const tab: Tab = TABS.some(([k]) => k === rawTab) ? (rawTab as Tab) : "keahlian";
  const b = ob.basics;
  const summary = [b.city, labelOf(meta.work_modes, b.work_mode)?.toLowerCase(), b.hours_per_week ? `${b.hours_per_week} jam/minggu` : null]
    .filter(Boolean)
    .join(" · ");

  const editLink = (step: number) => (
    <ButtonLink href={`/relawan/onboarding?langkah=${step}`} variant="ghost" size="sm" icon="edit">
      Ubah
    </ButtonLink>
  );

  const itemsOf = (types: ProfileItem["type"][]) => view.items.filter((i) => types.includes(i.type));

  let body;
  if (tab === "keahlian") {
    const evidenced = view.skills.filter((x) => x.status === "evidenced");
    const claimed = view.skills.filter((x) => x.status === "claimed");
    body = (
      <Card
        title="Keahlian"
        action={
          evidenced.length ? (
            <ButtonLink href="/relawan/konfirmasi" variant="ghost" size="sm" icon="check">
              Periksa keahlian
            </ButtonLink>
          ) : (
            editLink(4)
          )
        }
      >
        {view.skills.length ? (
          <div className={s.stackList}>
            {[...evidenced, ...claimed].map((x) => (
              <Meter key={x.skill_id} skill={x} />
            ))}
          </div>
        ) : (
          <Empty icon="award" title="Belum ada keahlian">
            Tulis keahlian Anda, lalu analisis profil untuk menemukan buktinya.
          </Empty>
        )}
        <p className={s.note}>
          Kekuatan keahlian dihitung dari bukti, peran Anda, dan seberapa baru pengalamannya, lalu pelan-pelan berkurang
          seiring waktu. Tambahkan pekerjaan terbaru untuk menjaganya.
        </p>
      </Card>
    );
  } else if (tab === "pengalaman" || tab === "portofolio") {
    const list = tab === "pengalaman" ? itemsOf(["experience"]) : itemsOf(["portfolio", "certificate"]);
    body = (
      <Card title={tab === "pengalaman" ? "Pengalaman" : "Portofolio & sertifikat"} action={editLink(tab === "pengalaman" ? 2 : 3)}>
        {list.length ? (
          <ItemLenses items={list} />
        ) : (
          <Empty icon="briefcase" title="Belum ada item" action={<ButtonLink href={`/relawan/onboarding?langkah=${tab === "pengalaman" ? 2 : 3}`}>Tambahkan</ButtonLink>} />
        )}
      </Card>
    );
  } else if (tab === "tujuan") {
    const g = ob.goals;
    body = (
      <Card title="Tujuan" action={editLink(5)}>
        <KeyValue
          rows={[
            ["Peran yang dituju", labelOf(meta.target_roles, g.target_role)],
            ["Ingin dipelajari", g.skills_to_learn.length ? g.skills_to_learn.map((x) => labelOf(meta.skills, x)).join(", ") : null],
            ["Jenis usaha", g.domains_of_interest.length ? g.domains_of_interest.map((x) => labelOf(meta.sectors, x)).join(", ") : null],
            ...meta.motives.map((m) => {
              const v = g.motives[m.value as keyof typeof g.motives];
              return [m.label, v ? `${v} dari 5` : null] as [string, string | null];
            }),
          ]}
        />
        <p className={s.note}>Tujuan hanya dipakai untuk mencarikan proyek yang Anda sukai. Tidak pernah dihitung sebagai keahlian.</p>
      </Card>
    );
  } else {
    body = (
      <Card title="Ketersediaan" action={editLink(1)}>
        <KeyValue
          rows={[
            ["Kota", b.city],
            ["Bahasa", b.languages.length ? b.languages.map((x) => labelOf(meta.languages, x)).join(", ") : null],
            ["Jam per minggu", b.hours_per_week ? `${b.hours_per_week} jam` : null],
            ["Cara kerja", labelOf(meta.work_modes, b.work_mode)],
            ["Tersedia", b.available_from ? `${formatDate(b.available_from)}${b.available_until ? ` – ${formatDate(b.available_until)}` : " dan seterusnya"}` : null],
          ]}
        />
      </Card>
    );
  }

  return (
    <VolunteerShell me={me}>
      <Page width="mid">
        <div className={s.hero}>
          <div className={s.heroWho}>
            <span className={s.avatar} aria-hidden="true">
              {initials(me.user.full_name)}
            </span>
            <div>
              <h1>{me.user.full_name}</h1>
              <p>{summary || "Lengkapi ketersediaan Anda"}</p>
            </div>
          </div>
          <div className={s.actions}>
            <ButtonLink href="/relawan/profil/pratinjau" variant="outline" size="sm" icon="eye">
              Lihat seperti UMKM melihat
            </ButtonLink>
          </div>
        </div>

        <AnalysisBanner view={view} />

        <nav className={s.tabs} aria-label="Bagian profil">
          {TABS.map(([k, label]) => (
            <Link key={k} href={`/relawan/profil?tab=${k}`} className={s.tab} aria-current={tab === k ? "page" : undefined} scroll={false}>
              <PendingLabel>{label}</PendingLabel>
            </Link>
          ))}
        </nav>
        {body}
      </Page>
    </VolunteerShell>
  );
}
