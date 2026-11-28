import type { ReactNode } from "react";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { CONTACT_EMAIL } from "@/content/site";
import s from "./legal.module.css";

/** Public text page (Tentang, Privasi, Syarat, Kontak) with the landing header and footer. */
export function LegalPage({ eyebrow, title, updated, children }: { eyebrow: string; title: string; updated?: string; children: ReactNode }) {
  return (
    <>
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <SiteHeader />
      <main id="konten" className={`container ${s.main}`}>
        <article className={s.article}>
          <header className={s.head}>
            <p className={s.eyebrow}>{eyebrow}</p>
            <h1>{title}</h1>
            {updated ? <p className={s.updated}>Terakhir diperbarui: {updated}</p> : null}
          </header>
          {children}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

/** The contact address, or an honest note while it is not configured. */
export function ContactEmail() {
  return CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <span>alamat email kontak (sedang disiapkan)</span>;
}
