"use client";

import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { Sparkle } from "@/components/ui/Sparkle";
import styles from "./not-found.module.css";

/** Shown when a page cannot load, most often because the API server is not running. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className={styles.page}>
      <Logo height={34} />
      <div className={styles.body}>
        <Sparkle size={36} color="var(--terracotta-400)" />
        <h1>Halaman ini belum bisa dimuat</h1>
        <p>Server Sokongin sedang tidak bisa dihubungi. Tunggu sebentar, lalu coba lagi.</p>
        <Button onClick={reset} icon="refresh">
          Coba lagi
        </Button>
      </div>
    </main>
  );
}
