"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";

/** Starts (or restarts) the profile analysis, then opens the progress screen. */
export function ReanalyzeButton({ label = "Analisis ulang", size = "sm" as "sm" | "md" }: { label?: string; size?: "sm" | "md" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span style={{ display: "inline-grid", gap: 6 }}>
      <Button
        size={size}
        icon="zap"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await api("/api/volunteer/analysis", { method: "POST" });
            router.push("/relawan/analisis");
          } catch (err) {
            setError(err instanceof ApiError ? err.message : "Gagal memulai analisis.");
            setBusy(false);
          }
        }}
      >
        {label}
      </Button>
      {error ? (
        <span role="alert" style={{ color: "var(--danger)", fontSize: 13.5, fontWeight: 600 }}>
          {error}
        </span>
      ) : null}
    </span>
  );
}
