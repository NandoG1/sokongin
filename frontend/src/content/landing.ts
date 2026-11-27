/**
 * All landing-page copy in one place.
 * Source of truth: prototype.html (screens "landing" and "how"). Keep the information identical
 * when editing wording; components only handle layout.
 */

export const routes = {
  home: "/",
  login: "/login",
  registerUmkm: "/register?role=umkm",
  registerVolunteer: "/register?role=relawan",
  howItWorks: "/#cara-kerja",
  faq: "/#faq",
} as const;

export const nav = {
  links: [
    { label: "Cara kerja", href: routes.howItWorks },
    { label: "Untuk relawan", href: routes.registerVolunteer },
  ],
  login: { label: "Masuk", href: routes.login },
  register: { label: "Daftar", href: routes.registerUmkm },
  drawer: [
    { label: "Beranda", href: routes.home, icon: "home" },
    { label: "Cara kerja & FAQ", href: routes.howItWorks, icon: "file" },
    { label: "Untuk relawan", href: routes.registerVolunteer, icon: "heart" },
    { label: "Masuk", href: routes.login, icon: "user" },
  ],
  drawerCtas: [
    { label: "Daftar sebagai UMKM", href: routes.registerUmkm, variant: "primary" },
    { label: "Daftar sebagai relawan", href: routes.registerVolunteer, variant: "outline" },
  ],
} as const;

export const hero = {
  badge: "Bantuan teknologi gratis untuk UMKM Indonesia",
  title: "Ceritakan kendala usaha Anda. Kami carikan relawan yang bisa membereskannya.",
  sub: "Tidak perlu tahu istilah teknis. AI Sokongin menerjemahkan cerita Anda jadi kebutuhan yang jelas, lalu mencocokkan relawan yang mampu dan mau membantu.",
  ctas: [
    { label: "Saya pemilik usaha (UMKM)", href: routes.registerUmkm, variant: "primary" },
    { label: "Saya relawan teknologi", href: routes.registerVolunteer, variant: "outline" },
  ],
  trust: [
    { icon: "shield", label: "UMKM terverifikasi NIK & NIB" },
    { icon: "heart", label: "Gratis untuk UMKM" },
    { icon: "users", label: "Cocok dua arah" },
  ],
} as const;

/** The sample recommendation shown in the hero (illustrative data from the prototype). */
export const sampleMatch = {
  label: "Contoh rekomendasi",
  verdict: "Sangat cocok dua arah",
  volunteer: {
    initials: "DP",
    name: "Dimas Pratama",
    meta: "Relawan · Bandung · 10 jam/minggu",
    score: 83,
  },
  fitTitle: "Cocok dengan kebutuhan Anda",
  fit: [
    { label: "Keahlian", value: 0.91 },
    { label: "Tugas serupa", value: 0.8 },
    { label: "Usaha serupa", value: 0.6 },
  ],
  interestTitle: "Minat relawan",
  interest: [{ label: "Sesuai tujuan", value: 0.85 }],
  interestNote: "Ingin berkembang di dasbor & otomatisasi.",
  reasonTitle: "Alasannya",
  reason: [
    { kind: "need", tag: "N3", text: "Pesanan tercatat otomatis" },
    { kind: "skill", text: "otomatisasi spreadsheet" },
    { kind: "evidence", text: "Sistem pesanan katering (2025)" },
  ],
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

export const values = [
  {
    icon: "eye",
    label: "Transparan",
    title: "Setiap rekomendasi ada alasannya",
    body: "Kebutuhan → keahlian → bukti dari proyek nyata relawan. Bukan skor misterius.",
  },
  {
    icon: "shield",
    label: "Aman",
    title: "Usaha nyata, relawan tenang",
    body: "Setiap akun UMKM diperiksa NIK dan NIB-nya oleh tim Sokongin sebelum bisa mengundang relawan.",
  },
  {
    icon: "flag",
    label: "Tuntas",
    title: "Diserahterimakan sampai bisa jalan sendiri",
    body: "Proyek sekali pasang selalu berakhir dengan panduan dan pelatihan untuk pemilik.",
  },
] as const;

/** From the prototype's "Cara kerja & FAQ" screen. */
export const faq = {
  id: "faq",
  title: "Pertanyaan yang sering diajukan",
  items: [
    {
      q: "Apakah saya perlu paham istilah teknis?",
      a: "Tidak. Ceritakan masalahnya, kami yang menyimpulkan keahlian yang dibutuhkan.",
    },
    {
      q: "Kenapa harus mengisi NIK dan NIB?",
      a: "Supaya relawan yakin mereka membantu usaha yang nyata. NIK dan NIB hanya dilihat oleh tim verifikasi Sokongin, tidak ditampilkan ke relawan.",
    },
    {
      q: "Apa yang bisa saya lakukan selama menunggu verifikasi?",
      a: "Anda bisa melengkapi profil usaha dan mengatur notifikasi. Membuat permintaan bantuan dan mengundang relawan terbuka setelah akun terverifikasi.",
    },
    {
      q: "Apakah gratis?",
      a: "Ya, gratis untuk UMKM. Relawan menyumbangkan waktunya.",
    },
    {
      q: "Bagaimana kecocokan ditentukan?",
      a: "Ada dua pemeriksaan: apakah relawan bisa mengerjakannya, dan apakah relawan mau. Keduanya harus tinggi.",
    },
    {
      q: "Siapa yang bisa melihat nomor WhatsApp saya?",
      a: "Nomor Anda baru dibagikan setelah relawan menerima undangan.",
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
  copyright: "© 2026 Sokongin · STACK 2026 · GDGoC ITB",
  links: [
    { label: "Tentang", href: "/tentang" },
    { label: "Privasi", href: "/privasi" },
    { label: "Syarat", href: "/syarat" },
    { label: "Kontak", href: "/kontak" },
  ],
} as const;
