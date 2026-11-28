/** Site-wide facts used by the public pages (Tentang, Privasi, Syarat, Kontak). */

/** Public contact address. Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel (read at build time). */
export const CONTACT_EMAIL: string | null = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;

export const LEGAL_UPDATED = "28 November 2026";
