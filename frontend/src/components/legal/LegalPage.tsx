import type { ReactNode } from "react";
import { Display } from "@/components/landing/Display";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { CONTACT_EMAIL } from "@/content/site";
import s from "./legal.module.css";

type Props = {
  title: string;
  /** One or two sentences under the title. */
  lead?: ReactNode;
  updated?: string;
  /** Section links for long pages; each id must exist on an <h2>. */
  toc?: { id: string; label: string }[];
  /** Shown next to the lead on wide screens (e.g. a photo). */
  aside?: ReactNode;
  children: ReactNode;
};

/** Public text page (Tentang, Privasi, Syarat, Kontak) with the landing header and footer. */
export function LegalPage({ title, lead, updated, toc, aside, children }: Props) {
  return (
    <>
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <SiteHeader />
      <main id="konten">
        <header className={`container ${s.head}`} data-aside={aside ? true : undefined}>
          <div className={s.headText}>
            <h1>
              <Display text={title} />
            </h1>
            {lead ? <p className={s.lead}>{lead}</p> : null}
            {updated ? <p className={s.updated}>Terakhir diperbarui {updated}</p> : null}
          </div>
          {aside ? <div className={s.aside}>{aside}</div> : null}
        </header>
        <div className={`container ${s.body}`} data-toc={toc ? true : undefined}>
          {toc ? (
            <nav className={s.toc} aria-label="Isi halaman">
              <ol>
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`}>{t.label}</a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <article className={s.article}>{children}</article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

/** The contact address, or an honest note while it is not configured. */
export function ContactEmail() {
  return CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <span>alamat email kontak (sedang disiapkan)</span>;
}
