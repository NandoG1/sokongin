import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import { Sparkle } from "@/components/ui/Sparkle";
import s from "./AuthShell.module.css";

// Same organic shape as the landing hero's mint blob.
const BLOB = "M318 52c62 46 82 150 44 236s-138 124-226 98S-8 282 6 190 84 54 160 30s96-24 158 22Z";

/** Layout for login and registration: a roomy white card centred on the cream ground,
 * with the brand's mint shapes and sparkles behind it. */
export function AuthShell({ children, size = "md" }: { children: ReactNode; size?: "md" | "lg" }) {
  return (
    <div className={s.shell}>
      <svg className={s.blobA} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
        <path d={BLOB} />
      </svg>
      <svg className={s.blobB} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
        <path d={BLOB} />
      </svg>

      <header className={s.top}>
        <Logo height={34} eager />
        <Link href="/" className={s.back}>
          <Icon name="arrowLeft" size={16} />
          Beranda
        </Link>
      </header>

      <main id="konten" className={s.main} data-size={size}>
        <Sparkle size={34} className={s.sparkA} />
        <Sparkle size={18} className={s.sparkB} color="var(--teal-500)" />
        <div className={s.card}>{children}</div>
      </main>

      <footer className={s.foot}>
        <span>© 2026 Sokongin</span>
        <span aria-hidden="true">·</span>
        <Link href="/privasi">Privasi</Link>
        <Link href="/syarat">Syarat</Link>
      </footer>
    </div>
  );
}
