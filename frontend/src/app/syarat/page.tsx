import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage } from "@/components/legal/LegalPage";
import { LEGAL_UPDATED } from "@/content/site";

export const metadata: Metadata = { title: "Syarat & Ketentuan" };

const TOC = [{ id: "tentang-layanan", label: "Tentang layanan" }, { id: "akun", label: "Akun" }, { id: "pemilik-usaha", label: "Pemilik usaha" }, { id: "relawan", label: "Relawan" }, { id: "kerja-sama-antara-umkm-dan-relawan", label: "Kerja sama antara UMKM dan relawan" }, { id: "hasil-ai", label: "Hasil AI" }, { id: "yang-tidak-boleh-dilakukan", label: "Yang tidak boleh dilakukan" }, { id: "batasan-tanggung-jawab", label: "Batasan tanggung jawab" }, { id: "perubahan-dan-hukum-yang-berlaku", label: "Perubahan dan hukum yang berlaku" }];

export default function TermsPage() {
  return (
    <LegalPage
      title="Syarat & Ketentuan"
      updated={LEGAL_UPDATED}
      toc={TOC}
      lead={
        <>
          Dengan membuat akun di Sokongin, Anda setuju dengan syarat berikut dan dengan{" "}
        <Link href="/privasi">Kebijakan Privasi</Link> kami.
        </>
      }
    >

      <h2 id="tentang-layanan">1. Tentang layanan</h2>
      <p>
        Sokongin mempertemukan pemilik UMKM yang butuh bantuan teknologi dengan relawan yang mau membantu. Layanan ini gratis untuk UMKM,
        dan relawan menyumbangkan waktunya tanpa bayaran.
      </p>

      <h2 id="akun">2. Akun</h2>
      <ul>
        <li>Isi data yang benar dan milik Anda sendiri. Satu orang cukup memakai satu akun.</li>
        <li>Jaga kerahasiaan kata sandi dan kode verifikasi. Tim Sokongin tidak pernah meminta kode verifikasi Anda.</li>
      </ul>

      <h2 id="pemilik-usaha">3. Pemilik usaha</h2>
      <ul>
        <li>NIK, NIB, dan foto KTP yang dikirim harus milik Anda atau usaha Anda, dan masih berlaku.</li>
        <li>
          Tim Sokongin memeriksa data tersebut secara manual. Kami dapat menolak atau membatalkan verifikasi kalau datanya tidak sesuai.
        </li>
      </ul>

      <h2 id="relawan">4. Relawan</h2>
      <ul>
        <li>Pengalaman, portofolio, dan keahlian yang Anda tulis harus benar. Rekomendasi dihitung dari data tersebut.</li>
        <li>Bantuan lewat Sokongin bersifat sukarela. Jangan meminta atau menawarkan bayaran atas nama Sokongin.</li>
      </ul>

      <h2 id="kerja-sama-antara-umkm-dan-relawan">5. Kerja sama antara UMKM dan relawan</h2>
      <p>
        Setelah relawan menerima undangan, rincian kerja sama (ruang lingkup, jadwal, akses akun, dan kepemilikan hasil) disepakati
        langsung oleh pemilik usaha dan relawan. Sokongin bukan pihak dalam kesepakatan itu dan tidak menjamin hasil pekerjaan. Di akhir
        proyek, pastikan semua kata sandi dan kepemilikan akun atau file diserahkan ke pemilik usaha.
      </p>

      <h2 id="hasil-ai">6. Hasil AI</h2>
      <p>
        Kebutuhan, keahlian, skor kecocokan, dan alasan rekomendasi dibuat otomatis oleh AI dan bisa keliru. Periksa dulu sebelum
        mengambil keputusan. Anda bisa mengoreksi keahlian yang disimpulkan.
      </p>

      <h2 id="yang-tidak-boleh-dilakukan">7. Yang tidak boleh dilakukan</h2>
      <ul>
        <li>Memakai data palsu atau data orang lain.</li>
        <li>Memakai kontak yang dibagikan lewat Sokongin untuk keperluan di luar kerja sama, termasuk promosi atau spam.</li>
        <li>Mengganggu, menipu, atau merugikan pengguna lain, atau mencoba membobol sistem Sokongin.</li>
      </ul>
      <p>Kami dapat menonaktifkan akun yang melanggar syarat ini.</p>

      <h2 id="batasan-tanggung-jawab">8. Batasan tanggung jawab</h2>
      <p>
        Sokongin disediakan apa adanya. Kami berusaha menjaga layanan tetap berjalan dan data tetap aman, tetapi tidak dapat menjamin
        layanan selalu tersedia atau bebas kesalahan.
      </p>

      <h2 id="perubahan-dan-hukum-yang-berlaku">9. Perubahan dan hukum yang berlaku</h2>
      <p>
        Syarat ini dapat berubah, dan tanggal di bagian atas halaman ikut diperbarui. Syarat ini tunduk pada hukum Republik Indonesia.
        Pertanyaan bisa dikirim ke <ContactEmail />.
      </p>
    </LegalPage>
  );
}
