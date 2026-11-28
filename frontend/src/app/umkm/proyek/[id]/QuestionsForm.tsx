"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/app/ui";
import { ChoiceCards, FormAlert } from "@/components/forms/Fields";
import s from "@/components/match/match.module.css";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import type { Project } from "@/lib/types";

const UNSURE = "unsure";

/** Prototype "r2": at most 3 questions, only when the answer changes the skills we look for.
 * "Saya belum yakin" shows the options side by side with their pros and cons. */
export function QuestionsForm({ project }: { project: Project }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const qs = project.questions;
  const complete = qs.every((q) => answers[q.id] && answers[q.id] !== UNSURE);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/umkm/projects/${project.id}/answers`, { body: { answers } });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mengirim jawaban.");
      setBusy(false);
    }
  }

  return (
    <div className={s.list} style={{ gap: 20 }}>
      {qs.map((q, i) => (
        <Card key={q.id} pad="lg">
          <div style={{ display: "grid", gap: 6 }}>
            <p className={s.small} style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {qs.length > 1 ? `Pertanyaan ${i + 1} dari ${qs.length}` : "1 pertanyaan singkat"}
            </p>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>{q.question}</h2>
            {q.about ? (
              <p className={s.small}>
                Tentang kalimat Anda: &ldquo;{q.about}&rdquo;. Jawaban ini mengubah relawan yang kami cari.
              </p>
            ) : null}
          </div>
          <ChoiceCards
            name={q.id}
            label={q.question}
            value={answers[q.id] ?? ""}
            onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
            options={[
              ...q.options.map((o) => ({ value: o.value, title: o.label, sub: o.detail })),
              { value: UNSURE, title: "Saya belum yakin, bantu saya memilih", sub: "Kami tunjukkan kelebihan dan kekurangan masing-masing" },
            ]}
          />
          {answers[q.id] === UNSURE ? (
            <>
              <div className={s.compare}>
                {q.options.map((o) => (
                  <div key={o.value} className={s.compareCol}>
                    <h4>{o.label}</h4>
                    <ul>
                      {o.pros.map((x) => (
                        <li key={x} className={s.pro}>
                          {x}
                        </li>
                      ))}
                      {o.cons.map((x) => (
                        <li key={x} className={s.con}>
                          {x}
                        </li>
                      ))}
                    </ul>
                    <Button size="sm" variant="outline" onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.value }))}>
                      Pilih ini
                    </Button>
                  </div>
                ))}
              </div>
              <p className={s.small}>Perbandingan memakai kondisi usaha Anda dari profil dan permintaan ini.</p>
            </>
          ) : null}
        </Card>
      ))}
      <FormAlert>{error}</FormAlert>
      <div className={s.between}>
        <span className={s.small}>Setelah dijawab, kami menyimpulkan keahlian dan membagi pekerjaan jadi peran.</span>
        <Button onClick={submit} loading={busy} disabled={!complete} arrow>
          Lanjut
        </Button>
      </div>
    </div>
  );
}
