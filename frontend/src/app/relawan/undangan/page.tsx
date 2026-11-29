import type { Metadata } from "next";
import Link from "next/link";
import { Card, Empty, Page, PageHead } from "@/components/app/ui";
import { VolunteerShell } from "@/components/app/shells";
import { InvitationPill } from "@/components/match/parts";
import s from "@/components/match/match.module.css";
import { ButtonLink } from "@/components/ui/Button";
import { PendingLabel } from "@/components/ui/PendingLabel";
import { formatDate } from "@/lib/format";
import { load, requireRole } from "@/lib/server";
import type { VolunteerInvitations } from "@/lib/types";

export const metadata: Metadata = { title: "Undangan" };

const TABS = [
  { key: "menunggu", label: "Menunggu", group: "waiting" },
  { key: "dijawab", label: "Dijawab", group: "answered" },
  { key: "ditutup", label: "Kedaluwarsa & ditutup", group: "closed" },
] as const;

/** Prototype "v-invites". Invitations expire automatically after 5 days. */
export default async function InvitationsInbox({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireRole("volunteer");
  const { tab } = await searchParams;
  const data = await load<VolunteerInvitations>("/api/volunteer/invitations");
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];
  const rows = data[current.group];

  return (
    <VolunteerShell me={me} invites={data.waiting.length}>
      <Page width="mid">
        <PageHead title="Undangan" sub="Undangan dari UMKM terverifikasi. Jawab dalam 5 hari, setelah itu undangan kedaluwarsa otomatis." />
        <nav className={s.tabs} aria-label="Status undangan">
          {TABS.map((t) => (
            <Link key={t.key} href={`/relawan/undangan?tab=${t.key}`} className={s.tab} aria-current={t.key === current.key ? "page" : undefined}>
              <PendingLabel>{t.label}</PendingLabel>
              {data[t.group].length ? <span className={s.count}>{data[t.group].length}</span> : null}
            </Link>
          ))}
        </nav>
        {rows.length ? (
          <div className={s.list}>
            {rows.map((i) => (
              <Card key={i.id}>
                <div className={s.between}>
                  <div>
                    <b>
                      {i.business} · {i.role_name}
                    </b>
                    <p className={s.small}>
                      {i.status === "sent"
                        ? `Jawab sebelum ${formatDate(i.expires_at)}`
                        : i.status === "withdrawn"
                          ? "Peran ini sudah diisi relawan lain"
                          : i.status === "expired"
                            ? "Tidak dijawab dalam 5 hari"
                            : i.responded_at
                              ? `Dijawab ${formatDate(i.responded_at)}`
                              : null}
                    </p>
                  </div>
                  <div className={s.actions} style={{ alignItems: "center" }}>
                    <InvitationPill status={i.status} />
                    <ButtonLink href={`/relawan/proyek/${i.role_id}`} size="sm" variant={i.status === "sent" ? "primary" : "outline"}>
                      {i.status === "sent" ? "Lihat & jawab" : "Lihat"}
                    </ButtonLink>
                  </div>
                </div>
                {i.message && i.status === "sent" ? <p className={s.small}>&ldquo;{i.message}&rdquo;</p> : null}
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <Empty
              icon="inbox"
              title={current.group === "waiting" ? "Tidak ada undangan menunggu" : "Belum ada"}
              action={current.group === "waiting" ? <ButtonLink href="/relawan/proyek">Cari proyek</ButtonLink> : undefined}
            >
              {current.group === "waiting" ? "Kami kabari lewat email kalau ada UMKM yang membutuhkan keahlian Anda." : null}
            </Empty>
          </Card>
        )}
      </Page>
    </VolunteerShell>
  );
}
