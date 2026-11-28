import type { Metadata } from "next";
import Image from "next/image";
import { LegalPage } from "@/components/legal/LegalPage";
import s from "@/components/legal/legal.module.css";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/content/landing";

export const metadata: Metadata = { title: "Tentang Sokongin" };

export default function AboutPage() {
  return (
    <LegalPage
      title="Satu skill disokong, satu usaha tertolong."
      lead="Banyak pemilik usaha kecil tahu persis apa yang merepotkan mereka, misalnya pesanan yang salah catat atau stok yang tiba-tiba habis, tetapi tidak tahu bantuan teknologi apa yang dibutuhkan. Di sisi lain, banyak mahasiswa dan pekerja teknologi ingin membantu sambil membangun pengalaman nyata. Sokongin mempertemukan keduanya."
      aside={
        <Image
          src="/images/landing/meja-warung.jpg"
          alt="Tangan penjual menyiapkan pesanan di meja kayu sebuah warung"
          width={1000}
          height={1333}
          sizes="(max-width: 900px) 92vw, 440px"
          priority
        />
      }
    >
      <h2>Cara kerjanya</h2>
      <ol>
        <li>
          <b>Pemilik usaha bercerita dengan bahasa sehari-hari.</b> AI Sokongin memecah cerita itu jadi kebutuhan yang jelas, lalu
          menyimpulkan keahlian yang dibutuhkan. Setiap keahlian punya alasan yang bisa dicek dan dikoreksi pemilik.
        </li>
        <li>
          <b>Relawan menuliskan pengalaman dan proyeknya.</b> Keahlian diambil dari pengalaman nyata, lengkap dengan kutipan buktinya,
          bukan hanya dari daftar yang diketik sendiri.
        </li>
        <li>
          <b>Kecocokan dihitung dari dua arah:</b> apakah relawan mampu mengerjakannya, dan apakah relawan mau. Keduanya harus tinggi.
        </li>
        <li>
          <b>Manusia yang memutuskan.</b> Pemilik usaha mengundang, relawan menerima atau menolak. Kontak baru dibagikan setelah keduanya
          setuju.
        </li>
      </ol>

      <h2>Aman dan bisa ditelusuri</h2>
      <p>
        Setiap akun UMKM diperiksa NIK dan NIB-nya oleh tim Sokongin sebelum bisa mengundang relawan, jadi relawan tahu mereka membantu
        usaha yang nyata. Setiap rekomendasi menunjukkan alasannya: kebutuhan, keahlian yang dibutuhkan, lalu bukti dari proyek relawan.
      </p>

      <div className={s.box}>
        <b>Sokongin dikembangkan untuk STACK 2026, GDGoC ITB.</b>
        <span>Gratis untuk UMKM. Relawan menyumbangkan waktu dan keahliannya.</span>
      </div>

      <div className={s.cta}>
        <ButtonLink href={routes.registerUmkm}>Daftar sebagai pemilik usaha</ButtonLink>
        <ButtonLink href={routes.registerVolunteer} variant="outline">
          Daftar sebagai relawan
        </ButtonLink>
      </div>
    </LegalPage>
  );
}
