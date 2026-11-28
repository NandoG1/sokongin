"use client";

import { useState } from "react";
import { Pill } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import type { ProfileItem, ProfileSkill } from "@/lib/types";
import s from "../profile.module.css";

const fmt = (v: number) => v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const roleText = (r: string | null) => (r === "lead" ? "memimpin" : r === "contributor" ? "berkontribusi" : null);

export function SkillConfirmList({ skills }: { skills: ProfileSkill[] }) {
  const [state, setState] = useState<Record<string, boolean | null>>(() =>
    Object.fromEntries(skills.map((x) => [x.skill_id, x.user_confirmed])),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function answer(id: string, correct: boolean) {
    setBusy(id);
    setError(null);
    try {
      const r = await api<{ user_confirmed: boolean }>(`/api/volunteer/skills/${id}/feedback`, {
        body: { verdict: correct ? "correct" : "incorrect" },
      });
      setState((p) => ({ ...p, [id]: r.user_confirmed }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan jawaban.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {error ? (
        <p role="alert" style={{ color: "var(--danger)", fontWeight: 600 }}>
          {error}
        </p>
      ) : null}
      {skills.map((x) => {
        const v = state[x.skill_id];
        return (
          <article key={x.skill_id} className={s.skillCard} data-verdict={v === true ? "yes" : v === false ? "no" : undefined}>
            <div className={s.skillHead}>
              <div className={s.skillName}>
                <h3>{x.label}</h3>
                <Pill tone="ok" icon="check">
                  Terbukti
                </Pill>
                {x.level ? <Pill tone="brand">{x.level}</Pill> : null}
              </div>
              <span className={s.score} title="Kekuatan keahlian, 0 sampai 1">
                {fmt(x.proficiency ?? 0)}
              </span>
            </div>

            {x.evidence.map((e) => (
              <div key={e.item_id} className={s.quote}>
                <span>
                  <b>{e.item_title}</b>
                  {[e.year, roleText(e.role)].filter(Boolean).length ? ` · ${[e.year, roleText(e.role)].filter(Boolean).join(" · ")}` : ""}
                </span>
                <q>{e.quote}</q>
              </div>
            ))}

            <div className={s.actions}>
              <Button
                size="sm"
                icon="check"
                variant={v === true ? "primary" : "soft"}
                onClick={() => answer(x.skill_id, true)}
                loading={busy === x.skill_id}
                aria-pressed={v === true}
              >
                {v === true ? "Sudah benar" : "Benar"}
              </Button>
              <Button
                size="sm"
                icon="close"
                variant={v === false ? "dangerSolid" : "danger"}
                onClick={() => answer(x.skill_id, false)}
                disabled={busy === x.skill_id}
                aria-pressed={v === false}
              >
                Tidak tepat
              </Button>
            </div>
            {v === false ? (
              <p className={s.note}>Ditandai tidak tepat. Keahlian ini tidak ditampilkan ke UMKM.</p>
            ) : null}
          </article>
        );
      })}
    </>
  );
}

/** One item, many lenses: skills, tool-agnostic tasks and context shown separately. */
export function ItemLenses({ items }: { items: ProfileItem[] }) {
  if (!items.length) return <p className={s.note}>Belum ada item yang dianalisis.</p>;
  return (
    <div>
      {items.map((it) => {
        const ctx = [it.context.domain, it.context.org_scale, it.context.end_user, ...it.context.constraints].filter(Boolean);
        return (
          <div key={it.id} className={s.lensItem}>
            <div className={s.lensTitle}>
              <b>{it.title}</b>
              <span>{[it.year, roleText(it.role)].filter(Boolean).join(" · ")}</span>
            </div>
            <dl className={s.lens}>
              <dt>Keahlian</dt>
              <dd>
                {it.skills.length ? (
                  <span className={s.chips}>
                    {it.skills.map((k) => (
                      <span key={k} className={s.chip}>
                        {k}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className={s.note}>Tidak ditemukan</span>
                )}
              </dd>
              {it.type !== "certificate" ? (
                <>
                  <dt>Tugas</dt>
                  <dd>{it.responsibilities.length ? it.responsibilities.join(" · ") : <span className={s.note}>Tidak ditemukan</span>}</dd>
                  <dt>Konteks</dt>
                  <dd>{ctx.length ? ctx.join(" · ") : <span className={s.note}>Tidak disebut</span>}</dd>
                </>
              ) : null}
            </dl>
          </div>
        );
      })}
    </div>
  );
}
