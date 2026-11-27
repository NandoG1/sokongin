"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { nav } from "@/content/landing";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const drawerId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Escape closes the drawer; page scroll is locked while it is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    const toggle = toggleRef.current;
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      // give focus back without jumping away from an anchor the user just picked
      toggle?.focus({ preventScroll: true });
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className={styles.header}>
        <div className={`container ${styles.bar}`}>
          <Logo eager />

          <nav className={styles.links} aria-label="Navigasi utama">
            {nav.links.map((l) => (
              <Link key={l.href} href={l.href} className={styles.link}>
                {l.label}
              </Link>
            ))}
          </nav>

          <div className={styles.actions}>
            <ButtonLink href={nav.login.href} variant="ghost" className={styles.login}>
              {nav.login.label}
            </ButtonLink>
            <ButtonLink href={nav.register.href} variant="primary">
              {nav.register.label}
            </ButtonLink>
            <button
              ref={toggleRef}
              type="button"
              className={styles.menuBtn}
              aria-label="Buka menu"
              aria-expanded={open}
              aria-controls={drawerId}
              onClick={() => setOpen(true)}
            >
              <Icon name="menu" size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Kept outside <header>: its backdrop-filter would become the containing block of this fixed layer. */}
      <div className={styles.drawerRoot} data-open={open} hidden={!open}>
        <div className={styles.scrim} onClick={close} aria-hidden="true" />
        <aside id={drawerId} className={styles.drawer} role="dialog" aria-modal="true" aria-label="Menu">
          <div className={styles.drawerHead}>
            <Logo height={30} onClick={close} />
            <button ref={closeRef} type="button" className={styles.menuBtn} aria-label="Tutup menu" onClick={close}>
              <Icon name="close" size={22} />
            </button>
          </div>

          <nav className={styles.drawerNav} aria-label="Menu">
            {nav.drawer.map((item) => (
              <Link key={item.label} href={item.href} className={styles.drawerItem} onClick={close}>
                <span className={styles.drawerIcon}>
                  <Icon name={item.icon} size={20} />
                </span>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.drawerFoot}>
            {nav.drawerCtas.map((c) => (
              <ButtonLink key={c.label} href={c.href} variant={c.variant} block onClick={close}>
                {c.label}
              </ButtonLink>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}
