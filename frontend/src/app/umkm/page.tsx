import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Banner, Card, Grid, IconTile, Page, PageHead, Pill, Timeline, verificationSteps } from "@/components/app/ui";
import { UmkmShell } from "@/components/app/shells";
import { ProjectStatusPill } from "@/components/match/parts";
import m from "@/components/match/match.module.css";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { firstName } from "@/lib/format";
import { load, requireUmkm } from "@/lib/server";
import type { ProjectList } from "@/lib/types";
import s from "./umkm.module.css";

export const metadata: Metadata = { title: "Beranda" };

/** Prototype "u-dash": waiting (features locked) vs verified (features open). */
export default async function UmkmDashboard({ searchParams }: { searchParams: Promise<{ disimpan?: string }> }) {
  const me = await requireUmkm();
  const { disimpan } = await searchParams;
  const u = me.umkm;
  const v = u.verification as "pending" | "approved" | "rejected";
  const verified = v === "approved";

  const head = (
    <PageHead
      eyebrow={u.business_name}
      title={`Selamat datang, ${firstName(me.user.full_name)}`}
      action={
        verified ? (
          <ButtonLink href="/umkm/permintaan" icon="plus">
            Ceritakan masalah baru
          </ButtonLink>
        ) : (
          <span className={s.lockNote}>
            <Icon name="lock" size={16} />
            Permintaan baru terkunci
          </span>
        )
      }
    />
  );

  const saved =
    disimpan === "profil" ? (
      <Banner tone="ok" icon="check" title="Profil usaha disimpan">
        Bisa diubah kapan saja dari menu akun.
      </Banner>
    ) : null;

  if (!verified) {
    const todo = [
      { done: true, title: "Buat akun & kirim data usaha", sub: "NIK, NIB, dan foto KTP sudah terkirim", href: "/umkm/status" },
      { done: u.profile_completed, title: "Lengkapi profil usaha", sub: "Dipakai otomatis untuk setiap permintaan", href: "/umkm/profil" },
      { done: false, title: "Pelajari cara kerja Sokongin", sub: "3 menit membaca", href: "/#cara-kerja" },
    ];
    const done = todo.filter((t) => t.done).length;

    return (
      <UmkmShell me={me}>
        <Page>
          {head}
          {saved}
          {v === "rejected" ? (
            <Banner
              tone="danger"
              icon="alert"
              title="Verifikasi belum berhasil"
              action={
                <ButtonLink href="/umkm/data-usaha" size="sm">
                  Perbaiki data
                </ButtonLink>
              }
            >
              Alasan: <b>{u.reject_reason}</b>
              {u.reject_note ? <> · &ldquo;{u.reject_note}&rdquo;</> : null}. Perbaiki data, lalu kirim ulang. Akun Anda
              tetap sama.
            </Banner>
          ) : (
            <Banner
              tone="warn"
              icon="clock"
              title="Akun Anda sedang diverifikasi"
              action={
                <ButtonLink href="/umkm/status" variant="outline" size="sm">
                  Lihat status
                </ButtonLink>
              }
            >
              Tim Sokongin memeriksa NIK dan NIB Anda, biasanya selesai dalam 1×24 jam. Fitur permintaan bantuan terbuka
              setelahnya.
            </Banner>
          )}

          <Grid cols="side">
            <Card title="Sambil menunggu" action={<span className={s.count}>{done}/3 selesai</span>}>
              <ul className={s.todo}>
                {todo.map((t) => (
                  <li key={t.title}>
                    <Link href={t.href} className={s.todoItem} data-done={t.done}>
                      <IconTile icon={t.done ? "check" : "arrowRight"} tone={t.done ? "ok" : "muted"} size={36} />
                      <span className={s.todoText}>
                        <b>{t.title}</b>
                        <span>{t.sub}</span>
                      </span>
                      {t.done ? <Pill tone="ok">Selesai</Pill> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Status verifikasi">
              <Timeline steps={verificationSteps(v)} />
            </Card>
          </Grid>

          <Grid cols={2}>
            {[
              {
                title: "Ceritakan masalah usaha",
                body: "Tulis kendala Anda dengan bahasa sehari-hari. AI kami menyimpulkan bantuan seperti apa yang dibutuhkan.",
                icon: "zap" as const,
              },
              {
                title: "Rekomendasi relawan",
                body: "Relawan yang cocok, lengkap dengan alasan dan bukti dari proyek mereka.",
                icon: "users" as const,
              },
            ].map((ftr) => (
              <Card key={ftr.title} tone="locked">
                <div className={s.feature}>
                  <div className={s.featureHead}>
                    <IconTile icon={ftr.icon} tone="muted" size={40} />
                    <Pill icon="lock">Terkunci</Pill>
                  </div>
                  <h3 className={s.featureTitle}>{ftr.title}</h3>
                  <p>{ftr.body}</p>
                </div>
              </Card>
            ))}
          </Grid>
        </Page>
      </UmkmShell>
    );
  }

  const { items: projects, actions } = await load<ProjectList>("/api/umkm/projects");
  const open = projects.filter((p) => p.status !== "closed");

  return (
    <UmkmShell me={me}>
      <Page>
        {head}
        {saved}
        {projects.length ? null : (
          <Banner tone="ok" icon="shield" title="Akun Anda sudah terverifikasi">
            Semua fitur Sokongin terbuka. Yuk mulai ceritakan masalah usaha Anda.
          </Banner>
        )}

        {actions.length ? (
          <Card tone="highlight" title="Perlu tindakan Anda">
            <div className={m.divided} style={{ display: "grid", gap: 12 }}>
              {actions.slice(0, 3).map((a) => (
                <div key={`${a.role_id}-${a.volunteer_name}`} className={m.between}>
                  <span>
                    <b>{a.volunteer_name}</b>{" "}
                    {a.status === "accepted" ? `menerima undangan untuk ${a.role_name}.` : `menolak ${a.role_name}: "${a.decline_reason}". Kandidat berikutnya sudah siap.`}
                  </span>
                  <ButtonLink
                    href={a.status === "accepted" ? `/umkm/proyek/${a.project_id}` : `/umkm/proyek/${a.project_id}/rekomendasi?peran=${a.role_id}`}
                    size="sm"
                    variant="outline"
                  >
                    {a.status === "accepted" ? "Lihat tim" : "Pilih lagi"}
                  </ButtonLink>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {open.length ? (
          <Card title="Permintaan saya" action={<ButtonLink href="/umkm/proyek" size="sm" variant="ghost">Lihat semua</ButtonLink>}>
            <div className={m.list}>
              {open.slice(0, 3).map((p) => (
                <Link key={p.id} href={`/umkm/proyek/${p.id}`} className={m.rowLink}>
                  <div className={m.rowHead}>
                    <h3>{p.title ?? "Permintaan sedang dibaca…"}</h3>
                    <ProjectStatusPill status={p.status} teamDone={p.roles.length > 0 && p.roles.every((r) => r.filled_by)} />
                  </div>
                  {p.roles.length ? (
                    <div className={m.pills}>
                      {p.roles.map((r) => (
                        <Pill key={r.id} tone={r.filled_by ? "ok" : "neutral"}>
                          {r.name}: {r.filled_by ? `✓ ${r.filled_by.name.split(" ")[0]}` : r.invites_pending ? `${r.invites_pending} undangan menunggu` : "belum terisi"}
                        </Pill>
                      ))}
                    </div>
                  ) : null}
                </Link>
              ))}
            </div>
          </Card>
        ) : null}

        <section className={s.ask} aria-labelledby="ask-title">
          <div>
            <h2 id="ask-title">{projects.length ? "Ada masalah lain yang ingin dibereskan?" : "Apa yang memperlambat usaha Anda?"}</h2>
            <p>
              Ceritakan dengan bahasa sehari-hari, seperti bercerita ke teman. Kami yang menyimpulkan bantuan teknologi
              seperti apa yang Anda butuhkan.
            </p>
            <div className={s.actions}>
              <ButtonLink href="/umkm/permintaan" variant="light" size="lg" arrow>
                Ceritakan masalah saya
              </ButtonLink>
            </div>
          </div>
          <Image src="/brand/logo-mark.png" alt="" width={258} height={243} className={s.askArt} />
        </section>

        <Card title="Begini alurnya">
          <ol className={s.flow}>
            {[
              ["Ceritakan", "Tulis kendala usaha dengan bahasa sehari-hari. Tidak perlu istilah teknis."],
              ["Pertanyaan singkat", "Kami hanya bertanya kalau jawabannya mengubah relawan yang dicari. Maksimal 3."],
              ["Cek kebutuhan", "Setiap keahlian ditarik dari kebutuhan Anda sendiri, dan bisa Anda koreksi."],
              ["Tim & peran", "Keahlian dibagi jadi peran. Tiap peran dicarikan relawannya sendiri."],
              ["Publikasikan", "Kontak Anda baru dibagikan setelah relawan menerima undangan."],
            ].map(([t, d], i) => (
              <li key={t}>
                <span className={s.flowNum}>{i + 1}</span>
                <b>{t}</b>
                <span>{d}</span>
              </li>
            ))}
          </ol>
        </Card>

        {u.profile_completed ? null : (
          <Banner
            tone="info"
            icon="store"
            title="Profil usaha belum lengkap"
            action={
              <ButtonLink href="/umkm/profil" size="sm">
                Lengkapi profil
              </ButtonLink>
            }
          >
            Relawan memakai profil ini untuk memahami usaha Anda: jenis usaha, skala, dan perangkat yang Anda pakai.
          </Banner>
        )}
      </Page>
    </UmkmShell>
  );
}
