import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: {
    default: "Sokongin · Bantuan teknologi gratis untuk UMKM",
    template: "%s · Sokongin",
  },
  description:
    "Ceritakan kendala usaha Anda. AI Sokongin menerjemahkan cerita Anda jadi kebutuhan yang jelas, lalu mencocokkan relawan teknologi yang mampu dan mau membantu.",
  applicationName: "Sokongin",
};

export const viewport: Viewport = {
  themeColor: "#faf9f5",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>{children}</body>
    </html>
  );
}
