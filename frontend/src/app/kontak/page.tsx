import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage } from "@/components/legal/LegalPage";
import s from "@/components/legal/legal.module.css";

export const metadata: Metadata = { title: "Kontak" };

export default function ContactPage() {
  return (
    <LegalPage eyebrow="Kontak" title="Hubungi kami">
      <p>
        Ada pertanyaan, menemukan masalah, atau ingin meminta data Anda dihapus? Kirim email ke <ContactEmail />.
      </p>
      <div className={s.box}>
        <b>Supaya kami bisa cepat membantu, sertakan:</b>
        <ul>
          <li>email akun Sokongin Anda (kirim dari alamat itu kalau bisa),</li>
          <li>jenis akun: pemilik usaha atau relawan,</li>
          <li>apa yang terjadi, dan halaman mana yang Anda buka.</li>
        </ul>
      </div>
      <p>
        Jangan pernah mengirim kata sandi, kode verifikasi, atau foto KTP lewat email. Tim Sokongin tidak akan pernah memintanya.
      </p>
      <h2>Sebelum menulis</h2>
      <ul>
        <li>
          Lupa kata sandi? Pakai <Link href="/lupa-kata-sandi">halaman lupa kata sandi</Link>.
        </li>
        <li>
          Pertanyaan umum tentang biaya, NIK/NIB, dan cara kerja ada di <Link href="/#faq">FAQ</Link>.
        </li>
        <li>
          Cara kami memakai data Anda dijelaskan di <Link href="/privasi">Kebijakan Privasi</Link>.
        </li>
      </ul>
    </LegalPage>
  );
}
