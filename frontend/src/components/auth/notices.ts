/** Messages for the ?google=... codes the API redirects back with. */
export const GOOGLE_NOTICES: Record<string, string> = {
  unconfigured: "Masuk dengan Google belum diaktifkan di server ini. Gunakan email dan kata sandi.",
  failed: "Masuk dengan Google dibatalkan atau gagal. Silakan coba lagi.",
  unverified: "Email di akun Google Anda belum terverifikasi oleh Google. Gunakan email dan kata sandi.",
  admin: "Akun admin hanya bisa masuk dengan email dan kata sandi.",
  no_account: "Email Google itu belum punya akun Sokongin. Pilih peran Anda di bawah, lalu lanjutkan dengan Google untuk mendaftar.",
  pick_role: "Pilih dulu Anda bergabung sebagai pemilik usaha atau relawan.",
};
