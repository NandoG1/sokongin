"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { api } from "@/lib/api";
import { initials } from "@/lib/format";
import s from "./AppHeader.module.css";

export type NavItem = { href: string; label: string; icon: IconName; locked?: boolean; badge?: number };
export type MenuItem = { href: string; label: string; icon: IconName };
export type StatusChip = { tone: "ok" | "warn" | "danger"; label: string; icon: IconName; href: string } | null;

type Props = {
  home: string;
  nav: NavItem[];
  menu: MenuItem[];
  /** Left out while the page is loading (loading.tsx): the nav works, the account menu waits. */
  user?: { name: string; email: string; roleLabel: string; subtitle?: string | null };
  status?: StatusChip;
  tag?: string;
  avatarTone?: "teal" | "terracotta";
};

export function AppHeader({ home, nav, menu, user, status, tag, avatarTone = "teal" }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const menuId = useId();
  const drawerId = useId();
  const menuRef = useRef<HTMLDivElement>(null);

  // The most specific nav entry that contains the current path is the active one
  // (so /admin/verifikasi/12 keeps "Verifikasi UMKM" lit, /umkm/permintaan does not light "Beranda").
  const matches = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const activeHref = [...nav, ...menu]
    .map((n) => n.href)
    .filter(matches)
    .sort((a, b) => b.length - a.length)[0];
  const isActive = (href: string) => href === activeHref;

  // Close the account menu on outside click / Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  async function logout() {
    setLeaving(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const avatar = user ? (
    <span className={s.avatar} data-tone={avatarTone} aria-hidden="true">
      {initials(user.name)}
    </span>
  ) : (
    <span className={s.avatar} data-ghost aria-hidden="true" />
  );

  const chip = status ? (
    <Link href={status.href} className={s.chip} data-tone={status.tone}>
      <Icon name={status.icon} size={15} />
      {status.label}
    </Link>
  ) : null;

  return (
    <>
      <header className={s.header}>
        <div className={s.bar}>
          <div className={s.brand}>
            <Logo href={home} height={30} eager />
            {tag ? <span className={s.tag}>{tag}</span> : null}
          </div>

          <nav className={s.nav} aria-label="Navigasi utama">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className={s.navLink} aria-current={isActive(n.href) ? "page" : undefined}>
                <Icon name={n.icon} size={18} />
                {n.label}
                {n.locked ? (
                  <span className={s.lock} title="Terbuka setelah akun terverifikasi">
                    <Icon name="lock" size={14} />
                    <span className="visually-hidden">(terkunci)</span>
                  </span>
                ) : null}
                {n.badge ? <span className={s.badge}>{n.badge}</span> : null}
              </Link>
            ))}
          </nav>

          <div className={s.right}>
            <span className={s.chipWrap}>{chip}</span>

            <div className={s.menuWrap} ref={menuRef}>
              <button
                type="button"
                className={s.avatarBtn}
                aria-expanded={menuOpen}
                aria-controls={menuId}
                aria-label="Menu akun"
                disabled={!user}
                onClick={() => setMenuOpen((v) => !v)}
              >
                {avatar}
                <Icon name="chevronDown" size={18} className={s.avatarCaret} />
              </button>
              {menuOpen && user ? (
                <div className={s.menu} id={menuId}>
                  <div className={s.menuUser}>
                    {avatar}
                    <span>
                      <b>{user.name}</b>
                      <span>{user.email}</span>
                      <span className={s.role}>{user.roleLabel}</span>
                    </span>
                  </div>
                  {menu.map((m) => (
                    <Link key={m.href} href={m.href} className={s.menuItem} onClick={() => setMenuOpen(false)}>
                      <Icon name={m.icon} size={18} />
                      {m.label}
                    </Link>
                  ))}
                  <button type="button" className={s.menuItem} onClick={logout} disabled={leaving}>
                    <Icon name="logout" size={18} />
                    {leaving ? "Keluar…" : "Keluar"}
                  </button>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              className={s.burger}
              aria-label="Buka menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              onClick={() => setDrawerOpen(true)}
            >
              <Icon name="menu" size={22} />
            </button>
          </div>
        </div>
      </header>

      <div className={s.drawerRoot} hidden={!drawerOpen}>
        <div className={s.scrim} onClick={() => setDrawerOpen(false)} aria-hidden="true" />
        <aside id={drawerId} className={s.drawer} role="dialog" aria-modal="true" aria-label="Menu">
          <div className={s.drawerHead}>
            <Logo href={home} height={28} onClick={() => setDrawerOpen(false)} />
            <button type="button" className={s.burger} style={{ display: "grid" }} aria-label="Tutup menu" onClick={() => setDrawerOpen(false)}>
              <Icon name="close" size={22} />
            </button>
          </div>
          {user ? (
            <div className={s.drawerUser}>
              {avatar}
              <span>
                <b>{user.name}</b>
                <span>{user.subtitle ?? user.roleLabel}</span>
              </span>
            </div>
          ) : null}
          {chip ? <div style={{ marginBottom: 12 }}>{chip}</div> : null}
          <nav className={s.drawerNav} aria-label="Menu">
            {[...nav, ...menu].map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={s.drawerItem}
                aria-current={isActive(n.href) ? "page" : undefined}
                onClick={() => setDrawerOpen(false)}
              >
                <span className={s.drawerIcon}>
                  <Icon name={n.icon} size={20} />
                </span>
                {n.label}
                {"locked" in n && n.locked ? (
                  <span className={s.drawerLock}>
                    <Icon name="lock" size={14} />
                    Terkunci
                  </span>
                ) : null}
              </Link>
            ))}
          </nav>
          <button type="button" className={s.drawerLogout} onClick={logout} disabled={leaving}>
            <Icon name="logout" size={20} />
            {leaving ? "Keluar…" : "Keluar"}
          </button>
        </aside>
      </div>
    </>
  );
}
