"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormAlert } from "@/components/forms/Fields";
import s from "@/components/match/match.module.css";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { api, ApiError } from "@/lib/api";
import type { Project } from "@/lib/types";

/** Prototype "r-analyze": polls the background AI run, then reloads the page into the next step. */
export function RequestProgress({ initial }: { initial: Project }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const running = p.status === "analyzing" || p.status === "deriving";

  useEffect(() => {
    if (!running) {
      if (p.status !== "failed") router.refresh();
      return;
    }
    const t = setTimeout(async () => {
      try {
        setP(await api<Project>(`/api/umkm/projects/${p.id}`));
      } catch {
        /* keep polling */
      }
    }, 2000);
    return () => clearTimeout(t);
  }, [p, running, router]);

  async function retry() {
    setRetrying(true);
    setError(null);
    try {
      setP(await api<Project>(`/api/umkm/projects/${p.id}/retry`, { method: "POST" }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memulai ulang.");
    } finally {
      setRetrying(false);
    }
  }

  const stageState = (i: number) => {
    const n = i + 1;
    if (p.stage > n) return "done";
    if (p.stage === n && running) return "current";
    return "todo";
  };

  return (
    <section className={s.load} aria-live="polite">
      <div className={s.loadHead}>
        <span className={s.pulse} data-on={running || undefined} aria-hidden="true">
          <Icon name={p.status === "failed" ? "alert" : "zap"} size={26} />
        </span>
        <div>
          <h1>{p.status === "failed" ? "Permintaan belum berhasil dibaca" : "Membaca permintaan Anda…"}</h1>
          <p>
            {p.status === "failed"
              ? p.error
              : "Biasanya kurang dari satu menit. Boleh tinggalkan halaman ini, kami kabari lewat email kalau sudah siap."}
          </p>
        </div>
      </div>
      <ol className={s.stages}>
        {p.stages.map((label, i) => {
          const st = stageState(i);
          return (
            <li key={label} className={s.stage} data-state={st}>
              <span className={s.stageIcon} aria-hidden="true">
                {st === "done" ? <Icon name="check" size={15} strokeWidth={3} /> : st === "current" ? <span className={s.spin} /> : null}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
      {p.status === "failed" ? (
        <>
          <FormAlert>{error}</FormAlert>
          <div className={s.actions}>
            <Button icon="refresh" onClick={retry} loading={retrying}>
              Coba lagi
            </Button>
            <ButtonLink href="/umkm" variant="ghost">
              Nanti saja
            </ButtonLink>
          </div>
        </>
      ) : null}
    </section>
  );
}
