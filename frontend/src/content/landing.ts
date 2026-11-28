/**
 * All landing-page copy in one place. Components only handle layout.
 * Facts must match what the app really does (e.g. contacts are shared by email after an
 * invitation is accepted; there is no certificate yet).
 */

export const routes = {
  home: "/",
  login: "/login",
  registerUmkm: "/register?role=umkm",
  registerVolunteer: "/register?role=relawan",
  howItWorks: "/#cara-kerja",
  volunteers: "/#relawan",
  faq: "/#faq",
} as const;

export const nav = {
  links: [
    { label: "Cara kerja", href: routes.howItWorks },
    { label: "Untuk relawan", href: routes.volunteers },
    { label: "Tanya jawab", href: routes.faq },
  ],
  login: { label: "Masuk", href: routes.login },
  register: { label: "Daftar", href: routes.registerUmkm },
  drawer: [
    { label: "Beranda", href: routes.home },
    { label: "Cara kerja", href: routes.howItWorks },
    { label: "Untuk relawan", href: routes.volunteers },
    { label: "Tanya jawab", href: routes.faq },
    { label: "Masuk", href: routes.login },
  ],
  drawerCtas: [
    { label: "Daftar sebagai pemilik usaha", href: routes.registerUmkm, variant: "primary" },
    { label: "Daftar sebagai relawan", href: routes.registerVolunteer, variant: "outline" },
  ],
} as const;

/** A phrase of the owner's note. `need` marks what Sokongin understood from it. */
export type NotePart = { text: string; need?: string };

export const hero = {
  title: "Ceritakan kendala usaha Anda. Kami carikan relawan yang bisa membereskannya.",
  sub: "Tidak perlu tahu istilah teknis. Tulis kendalanya seperti bercerita ke teman. Kami ubah jadi kebutuhan yang jelas, lalu mencarikan relawan teknologi yang mampu dan mau membantu.",
  primary: { label: "Daftar sebagai pemilik usaha", href: routes.registerUmkm },
  secondary: { label: "Saya relawan teknologi", href: routes.registerVolunteer },
  fineprint: "Gratis untuk UMKM. Setiap usaha diperiksa NIK dan NIB-nya sebelum bisa mengundang relawan.",
  photo: {
    src: "/images/landing/pedagang-pasar.jpg",
    alt: "Seorang ibu pedagang sayur memilah cabai di lapaknya di pasar tradisional",
  },
  /** The owner's own words, in handwriting; highlighted phrases became needs. */
  note: [
    { text: "Pembeli maunya " },
    { text: "lihat produk", need: "N1" },
    { text: " dan " },
    { text: "pesan sendiri", need: "N2" },
    { text: ". Saya sering " },
    { text: "salah catat pesanan", need: "N3" },
    { text: ", stok bahan baku juga " },
    { text: "suka tiba-tiba habis", need: "N4" },
    { text: "." },
  ] satisfies NotePart[],
  noteCaption: "Contoh cerita dari pemilik usaha keripik singkong rumahan.",
} as const;

export const howItWorks = {
  id: "cara-kerja",
  kicker: "Cara kerja",
  title: "Dua sisi, satu kecocokan",
  sub: "Kecocokan baru terjadi kalau UMKM dan relawan sama-sama setuju.",
  joinLabel: "Cocok dua arah",
  lanes: [
    {
      key: "umkm",
      icon: "store",
      title: "Untuk pemilik usaha",
      steps: [
        { strong: "Daftar dengan NIK & NIB.", rest: "Sambil diverifikasi, lengkapi profil usaha." },
        { strong: "Ceritakan masalah", rest: "dengan bahasa sehari-hari." },
        { strong: "Jawab maksimal 3 pertanyaan singkat.", rest: "" },
        { strong: "Cek kebutuhan", rest: "yang kami simpulkan, lalu undang relawan." },
        { strong: "Sistem dibuat dan diserahterimakan.", rest: "" },
      ],
    },
    {
      key: "relawan",
      icon: "laptop",
      title: "Untuk relawan",
      steps: [
        { strong: "Tambahkan pengalaman & proyek.", rest: "" },
        { strong: "Konfirmasi keahlian", rest: "yang kami temukan beserta buktinya." },
        { strong: "Ceritakan tujuan", rest: "dan keahlian yang ingin dipelajari." },
        { strong: "Terima undangan", rest: "yang cocok dengan Anda." },
        { strong: "Dapat sertifikat & studi kasus", rest: "untuk portofolio." },
      ],
    },
  ],
} as const;

export const trust = {
  title: "Aman untuk kedua pihak",
  photo: { src: "/images/landing/batik-canting.jpg", alt: "Tangan perajin menorehkan malam dengan canting di atas kain batik" },
  items: [
    {
      lead: "Usahanya nyata.",
      body: "Tim Sokongin memeriksa NIK dan NIB setiap UMKM sebelum bisa mengundang relawan. Data itu tidak pernah ditampilkan ke relawan.",
    },
    {
      lead: "Rekomendasinya bisa ditelusuri.",
      body: "Kebutuhan, keahlian, lalu bukti dari proyek relawan. Bukan skor misterius.",
    },
    {
      lead: "Kontak dibagikan setelah sepakat.",
      body: "Email pemilik usaha dan relawan baru saling terlihat setelah relawan menerima undangan.",
    },
    {
      lead: "Selesai sampai bisa jalan sendiri.",
      body: "Proyek sekali pasang selalu menyertakan tugas membuat panduan dan melatih pemilik.",
    },
  ],
} as const;

export const faq = {
  id: "faq",
  title: "Tanya jawab",
  more: "Pertanyaan lain? Kirim lewat halaman kontak.",
  items: [
    {
      q: "Apakah saya perlu paham istilah teknis?",
      a: "Tidak. Ceritakan masalahnya dengan bahasa Anda sendiri, kami yang menyimpulkan keahlian yang dibutuhkan. Anda tetap bisa mengoreksinya sebelum mencari relawan.",
    },
    {
      q: "Apakah gratis?",
      a: "Ya, gratis untuk UMKM. Relawan menyumbangkan waktu dan keahliannya.",
    },
    {
      q: "Kenapa harus mengisi NIK dan NIB?",
      a: "Supaya relawan yakin mereka membantu usaha yang nyata. NIK, NIB, dan foto KTP hanya dilihat tim verifikasi Sokongin, tidak pernah ditampilkan ke relawan.",
    },
    {
      q: "Apa yang bisa saya lakukan selama menunggu verifikasi?",
      a: "Lengkapi profil usaha. Membuat permintaan bantuan dan mengundang relawan terbuka setelah akun terverifikasi, biasanya dalam satu hari. Hasilnya kami kirim lewat email.",
    },
    {
      q: "Bagaimana kecocokan ditentukan?",
      a: "Ada dua pemeriksaan: apakah relawan mampu mengerjakannya (keahlian, tugas serupa, usaha serupa, waktu luang), dan apakah relawan mau (sesuai tujuan dan keahlian yang ingin dipelajari). Keduanya harus tinggi.",
    },
    {
      q: "Siapa yang bisa melihat kontak saya?",
      a: "Email Anda baru dibagikan setelah relawan menerima undangan, dan hanya ke relawan di proyek itu.",
    },
  ],
} as const;

export const closing = {
  /** Brand tagline from the brand board (color.jpeg). */
  title: "Satu skill disokong, satu usaha tertolong.",
  ctas: [
    { label: "Mulai sebagai UMKM", href: routes.registerUmkm, variant: "primary" },
    { label: "Mulai sebagai relawan", href: routes.registerVolunteer, variant: "outline" },
  ],
} as const;

export const footer = {
  copyright: "© 2026 Sokongin. Dibuat untuk STACK 2026, GDGoC ITB.",
  links: [
    { label: "Tentang", href: "/tentang" },
    { label: "Privasi", href: "/privasi" },
    { label: "Syarat", href: "/syarat" },
    { label: "Kontak", href: "/kontak" },
  ],
} as const;
