import type { ReactNode } from "react";
import type { Me } from "@/lib/types";
import { AppHeader, type MenuItem, type NavItem, type StatusChip } from "./AppHeader";

function umkmChip(me: Me): StatusChip {
  const v = me.umkm?.verification;
  if (v === "approved") return { tone: "ok", label: "Terverifikasi", icon: "shield", href: "/umkm/status" };
  if (v === "rejected") return { tone: "danger", label: "Perlu perbaikan data", icon: "alert", href: "/umkm/status" };
  if (v === "pending") return { tone: "warn", label: "Menunggu verifikasi", icon: "clock", href: "/umkm/status" };
  return null;
}

// Nav per area, shared by the real shells and the loading shells so both headers stay identical.
const umkmNav = (locked: boolean): NavItem[] => [
  { href: "/umkm", label: "Beranda", icon: "home" },
  { href: "/umkm/permintaan", label: "Permintaan baru", icon: "plus", locked },
  { href: "/umkm/proyek", label: "Proyek saya", icon: "briefcase", locked },
];
const UMKM_MENU: MenuItem[] = [
  { href: "/umkm/profil", label: "Profil usaha", icon: "store" },
  { href: "/umkm/status", label: "Akun & verifikasi", icon: "shield" },
  { href: "/#faq", label: "Bantuan & FAQ", icon: "file" },
];

const volunteerNav = (invites?: number): NavItem[] => [
  { href: "/relawan", label: "Beranda", icon: "home" },
  { href: "/relawan/proyek", label: "Cari proyek", icon: "search" },
  { href: "/relawan/undangan", label: "Undangan", icon: "inbox", badge: invites || undefined },
  { href: "/relawan/profil", label: "Profil saya", icon: "user" },
];
const VOLUNTEER_MENU: MenuItem[] = [
  { href: "/relawan/onboarding", label: "Ubah data profil", icon: "edit" },
  { href: "/#cara-kerja", label: "Cara kerja", icon: "file" },
];

const adminNav = (pending?: number): NavItem[] => [{ href: "/admin", label: "Verifikasi UMKM", icon: "shield", badge: pending }];

const skipLink = (
  <a href="#konten" className="skip-link">
    Lewati ke konten
  </a>
);

/** Business owner area (prototype navUmkm). Request features stay locked until verified. */
export function UmkmShell({ me, children }: { me: Me; children: ReactNode }) {
  const locked = me.umkm?.verification !== "approved";
  return (
    <>
      {skipLink}
      <AppHeader
        home="/umkm"
        nav={umkmNav(locked)}
        menu={UMKM_MENU}
        user={{
          name: me.user.full_name,
          email: me.user.email,
          roleLabel: "Pemilik usaha",
          subtitle: me.umkm?.business_name,
        }}
        status={umkmChip(me)}
      />
      {children}
    </>
  );
}

export function VolunteerShell({ me, invites, children }: { me: Me; invites?: number; children: ReactNode }) {
  return (
    <>
      {skipLink}
      <AppHeader
        home="/relawan"
        nav={volunteerNav(invites)}
        menu={VOLUNTEER_MENU}
        user={{ name: me.user.full_name, email: me.user.email, roleLabel: "Relawan teknologi" }}
        avatarTone="terracotta"
      />
      {children}
    </>
  );
}

export function AdminShell({ me, pending, children }: { me: Me; pending?: number; children: ReactNode }) {
  return (
    <>
      {skipLink}
      <AppHeader
        home="/admin"
        tag="Admin"
        nav={adminNav(pending)}
        menu={[]}
        user={{ name: me.user.full_name, email: me.user.email, roleLabel: "Admin Sokongin" }}
      />
      {children}
    </>
  );
}

// ---------------------------------------------------------------- loading.tsx
// The shells live inside each page, so a route's loading.tsx replaces the header too. These
// render the same header without account data (no badges, locks or status chip yet), so it
// stays put and clickable while the page loads.

export function UmkmShellLoading({ children }: { children: ReactNode }) {
  return (
    <>
      {skipLink}
      <AppHeader home="/umkm" nav={umkmNav(false)} menu={UMKM_MENU} />
      {children}
    </>
  );
}

export function VolunteerShellLoading({ children }: { children: ReactNode }) {
  return (
    <>
      {skipLink}
      <AppHeader home="/relawan" nav={volunteerNav()} menu={VOLUNTEER_MENU} avatarTone="terracotta" />
      {children}
    </>
  );
}

export function AdminShellLoading({ children }: { children: ReactNode }) {
  return (
    <>
      {skipLink}
      <AppHeader home="/admin" tag="Admin" nav={adminNav()} menu={[]} />
      {children}
    </>
  );
}
