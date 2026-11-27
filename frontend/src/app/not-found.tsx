import type { Metadata } from "next";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Sparkle } from "@/components/ui/Sparkle";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Halaman belum tersedia",
};

export default function NotFound() {
  return (
    <main className={styles.page}>
      <Logo height={34} />
      <div className={styles.body}>
        <Sparkle size={36} />
        <h1>Halaman ini belum tersedia</h1>
        <p>Halaman yang Anda cari belum ada atau sedang kami siapkan.</p>
        <ButtonLink href="/" variant="primary" arrow>
          Kembali ke beranda
        </ButtonLink>
      </div>
    </main>
  );
}
