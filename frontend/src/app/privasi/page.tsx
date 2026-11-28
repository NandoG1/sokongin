import type { Metadata } from "next";
import { ContactEmail, LegalPage } from "@/components/legal/LegalPage";
import { LEGAL_UPDATED } from "@/content/site";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

const TOC = [{ id: "data-yang-kami-kumpulkan", label: "Data yang kami kumpulkan" }, { id: "untuk-apa-data-dipakai", label: "Untuk apa data dipakai" }, { id: "siapa-yang-bisa-melihat-data-anda", label: "Siapa yang bisa melihat data Anda" }, { id: "layanan-pihak-ketiga", label: "Layanan pihak ketiga" }, { id: "keamanan", label: "Keamanan" }, { id: "berapa-lama-data-disimpan", label: "Berapa lama data disimpan" }, { id: "hak-anda", label: "Hak Anda" }, { id: "perubahan-kebijakan", label: "Perubahan kebijakan" }];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      updated={LEGAL_UPDATED}
      toc={TOC}
      lead={
        <>
          Halaman ini menjelaskan data apa yang dikumpulkan Sokongin, untuk apa, siapa yang bisa melihatnya, dan apa hak Anda. Sokongin
        mempertemukan pemilik usaha mikro, kecil, dan menengah (UMKM) dengan relawan teknologi.
        </>
      }
    >

      <h2 id="data-yang-kami-kumpulkan">Data yang kami kumpulkan</h2>
      <ul>
        <li>
          <b>Semua akun:</b> nama, email, dan kata sandi (disimpan sebagai hash Argon2id sehingga tidak bisa dibaca siapa pun), atau ID
          akun Google kalau Anda masuk dengan Google. Kami juga mencatat waktu Anda menyetujui syarat, sesi masuk, dan jenis peramban
          yang dipakai.
        </li>
        <li>
          <b>Pemilik usaha:</b> nama usaha, nama pemilik, NIK, NIB, dan foto KTP untuk verifikasi; profil usaha (jenis usaha, provinsi,
          kota, deskripsi, jumlah orang, pesanan per hari, tempat berjualan, perangkat); serta permintaan bantuan dan jawaban yang Anda
          tulis.
        </li>
        <li>
          <b>Relawan:</b> kota, bahasa, ketersediaan, pengalaman, portofolio, sertifikat, tautan, keahlian, tujuan, dan motivasi. CV
          berformat PDF hanya dibaca untuk mengisi formulir dan tidak kami simpan.
        </li>
        <li>
          <b>Aktivitas pencocokan:</b> undangan, jawaban, alasan menolak, tanda &ldquo;Saya tertarik&rdquo; dan &ldquo;Tidak
          cocok&rdquo;, serta konfirmasi keahlian. Data ini dipakai untuk memperbaiki rekomendasi.
        </li>
      </ul>

      <h2 id="untuk-apa-data-dipakai">Untuk apa data dipakai</h2>
      <ul>
        <li>Memastikan setiap akun UMKM adalah usaha nyata (verifikasi NIK dan NIB oleh tim Sokongin).</li>
        <li>Menyimpulkan kebutuhan dan keahlian dari cerita UMKM, menganalisis pengalaman relawan, lalu mencocokkan keduanya.</li>
        <li>Mengirim email: kode verifikasi, hasil verifikasi, undangan dan jawabannya, serta tautan atur ulang kata sandi.</li>
        <li>Menjaga keamanan akun dan memperbaiki kualitas rekomendasi.</li>
      </ul>
      <p>
        Skor dan rekomendasi dibuat otomatis, tetapi keputusan selalu diambil manusia: tim verifikasi menyetujui akun, pemilik usaha
        memilih siapa yang diundang, dan relawan memilih menerima atau menolak.
      </p>

      <h2 id="siapa-yang-bisa-melihat-data-anda">Siapa yang bisa melihat data Anda</h2>
      <ul>
        <li>
          <b>NIK, NIB, dan foto KTP</b> hanya bisa dilihat tim verifikasi Sokongin. Data ini tidak pernah ditampilkan ke relawan dan
          tidak pernah dikirim ke layanan AI.
        </li>
        <li>
          <b>Relawan</b> melihat nama usaha, kota, jenis usaha, deskripsi, kebutuhan, peran, dan tugas dari permintaan yang sudah
          dipublikasikan.
        </li>
        <li>
          <b>Pemilik usaha</b> melihat profil relawan yang direkomendasikan: nama, kota, ketersediaan, pengalaman, keahlian, dan tujuan.
        </li>
        <li>
          <b>Email</b> pemilik usaha dan relawan baru dibagikan satu sama lain (dan ke rekan satu tim) setelah relawan menerima undangan.
        </li>
      </ul>

      <h2 id="layanan-pihak-ketiga">Layanan pihak ketiga</h2>
      <p>Untuk menjalankan Sokongin kami memakai layanan berikut. Sebagian servernya berada di luar Indonesia.</p>
      <ul>
        <li>
          <b>Google Gemini API</b> untuk analisis AI: teks pengalaman relawan, CV, dan teks permintaan bantuan UMKM. Pada layanan Gemini
          tingkat gratis, Google dapat memakai konten yang dikirim untuk meningkatkan produknya (lihat{" "}
          <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
            syarat Gemini API
          </a>
          ).
        </li>
        <li>
          <b>Google</b> untuk masuk dengan akun Google (nama dan email).
        </li>
        <li>
          <b>Brevo</b> untuk mengirim email.
        </li>
        <li>
          <b>Supabase</b> (basis data), <b>Railway</b> (server aplikasi dan penyimpanan foto KTP), dan <b>Vercel</b> (situs web).
        </li>
      </ul>

      <h2 id="keamanan">Keamanan</h2>
      <ul>
        <li>Kata sandi disimpan sebagai hash Argon2id. Token sesi disimpan dalam cookie HttpOnly, dan di server hanya hash-nya yang disimpan.</li>
        <li>
          Foto KTP disimpan di luar folder publik dan hanya bisa dibuka tim verifikasi. Saat diunggah, metadata foto (misalnya lokasi
          GPS) dihapus.
        </li>
        <li>Tautan atur ulang kata sandi hanya berlaku 30 menit dan hanya bisa dipakai sekali.</li>
      </ul>

      <h2 id="berapa-lama-data-disimpan">Berapa lama data disimpan</h2>
      <p>
        Data disimpan selama akun Anda aktif. Riwayat pengajuan verifikasi disimpan sebagai catatan pemeriksaan. Untuk menghapus akun
        beserta datanya, hubungi kami lewat <ContactEmail />.
      </p>

      <h2 id="hak-anda">Hak Anda</h2>
      <p>
        Sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, Anda berhak meminta akses dan salinan data Anda,
        memperbaiki data yang salah, meminta penghapusan, dan menarik persetujuan. Sebagian besar data profil bisa Anda ubah sendiri di
        aplikasi. Untuk permintaan lain, kirim email ke <ContactEmail /> dari alamat email akun Anda.
      </p>

      <h2 id="perubahan-kebijakan">Perubahan kebijakan</h2>
      <p>Kalau kebijakan ini berubah, tanggal di bagian atas halaman ikut diperbarui.</p>
    </LegalPage>
  );
}
