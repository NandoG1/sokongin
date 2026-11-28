"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormAlert } from "@/components/forms/Fields";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { api, ApiError } from "@/lib/api";
import type { AnalysisState } from "@/lib/types";
import s from "../profile.module.css";

/** Polls the background analysis and shows the prototype's four stages. */
export function AnalysisProgress({ initial }: { initial: AnalysisState }) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const a = state.analysis!;
  const running = a.status === "queued" || a.status === "running";

  useEffect(() => {
    if (a.status === "done") {
      const t = setTimeout(() => router.replace("/relawan/konfirmasi"), 700);
      return () => clearTimeout(t);
    }
    if (!running) return;
    const t = setTimeout(async () => {
      try {
        setState(await api<AnalysisState>("/api/volunteer/analysis"));
      } catch {
        /* keep polling */
      }
    }, 1500);
    return () => clearTimeout(t);
  }, [state, a.status, running, router]);

  async function retry() {
    setRetrying(true);
    setError(null);
    try {
      setState(await api<AnalysisState>("/api/volunteer/analysis", { method: "POST" }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memulai ulang.");
    } finally {
      setRetrying(false);
    }
  }

  const stageState = (i: number) => {
    const n = i + 1;
    if (a.status === "done" || a.stage > n) return "done";
    if (a.stage === n && running) return "current";
    if (a.status === "failed" && a.stage === n) return "failed";
    return "todo";
  };

  return (
    <section className={s.load} aria-live="polite">
      <div className={s.loadHead}>
        <span className={s.pulse} data-on={running || undefined} aria-hidden="true">
          <Icon name={a.status === "failed" ? "alert" : a.status === "done" ? "check" : "zap"} size={26} />
        </span>
        <div>
          <h1>
            {a.status === "failed"
              ? "Analisis belum berhasil"
              : a.status === "done"
                ? "Selesai. Membuka hasilnya…"
                : "Menganalisis pengalaman Anda…"}
          </h1>
          <p>
            {a.status === "failed"
              ? a.error
              : "Sekitar 30 detik. Setiap item kami baca terpisah. Boleh tinggalkan halaman ini, hasilnya tersimpan di profil Anda."}
          </p>
        </div>
      </div>

      <ol className={s.stages}>
        {state.stages.map((label, i) => {
          const st = stageState(i);
          return (
            <li key={label} className={s.stage} data-state={st}>
              <span className={s.stageIcon} aria-hidden="true">
                {st === "done" ? <Icon name="check" size={15} strokeWidth={3} /> : st === "current" ? <span className={s.spin} /> : null}
              </span>
              <span>{label}</span>
              {i === 1 && a.items_total ? (
                <span className={s.stageCount}>
                  {a.items_done}/{a.items_total} item
                </span>
              ) : (
                <span />
              )}
            </li>
          );
        })}
      </ol>

      {a.status === "failed" ? (
        <>
          <FormAlert>{error}</FormAlert>
          <div className={s.actions}>
            <Button icon="refresh" onClick={retry} loading={retrying}>
              Coba lagi
            </Button>
            <ButtonLink href="/relawan" variant="ghost">
              Nanti saja
            </ButtonLink>
          </div>
        </>
      ) : null}
    </section>
  );
}
