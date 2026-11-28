import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage } from "@/components/legal/LegalPage";
import s from "@/components/legal/legal.module.css";

export const metadata: Metadata = { title: "Kontak" };

export default function ContactPage() {
  return (
    <LegalPage
      title="Hubungi kami"
      lead={
        <>
          Ada pertanyaan, menemukan masalah, atau ingin meminta data Anda dihapus? Kirim email ke <ContactEmail />.
        </>
      }
    >
      <div className={s.box}>
        <b>Supaya kami bisa cepat membantu, sertakan:</b>
        <ul>
          <li>email akun Sokongin Anda, dan kirim dari alamat itu kalau bisa,</li>
          <li>jenis akun Anda: pemilik usaha atau relawan,</li>
          <li>apa yang terjadi, dan halaman mana yang sedang Anda buka.</li>
        </ul>
      </div>
      <p>Jangan pernah mengirim kata sandi, kode verifikasi, atau foto KTP lewat email. Tim Sokongin tidak akan pernah memintanya.</p>

      <h2>Mungkin sudah terjawab di sini</h2>
      <ul>
        <li>
          Lupa kata sandi? Buka <Link href="/lupa-kata-sandi">halaman lupa kata sandi</Link>.
        </li>
        <li>
          Pertanyaan soal biaya, NIK dan NIB, dan cara kerja ada di <Link href="/#faq">tanya jawab</Link>.
        </li>
        <li>
          Cara kami memakai data Anda dijelaskan di <Link href="/privasi">Kebijakan Privasi</Link>.
        </li>
      </ul>
    </LegalPage>
  );
}
