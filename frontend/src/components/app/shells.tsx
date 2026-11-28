import type { ReactNode } from "react";
import type { Me } from "@/lib/types";
import { AppHeader, type StatusChip } from "./AppHeader";

function umkmChip(me: Me): StatusChip {
  const v = me.umkm?.verification;
  if (v === "approved") return { tone: "ok", label: "Terverifikasi", icon: "shield", href: "/umkm/status" };
  if (v === "rejected") return { tone: "danger", label: "Perlu perbaikan data", icon: "alert", href: "/umkm/status" };
  if (v === "pending") return { tone: "warn", label: "Menunggu verifikasi", icon: "clock", href: "/umkm/status" };
  return null;
}

/** Business owner area (prototype navUmkm). Request features stay locked until verified. */
export function UmkmShell({ me, children }: { me: Me; children: ReactNode }) {
  const locked = me.umkm?.verification !== "approved";
  return (
    <>
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <AppHeader
        home="/umkm"
        nav={[
          { href: "/umkm", label: "Beranda", icon: "home" },
          { href: "/umkm/permintaan", label: "Permintaan baru", icon: "plus", locked },
          { href: "/umkm/proyek", label: "Proyek saya", icon: "briefcase", locked },
        ]}
        menu={[
          { href: "/umkm/profil", label: "Profil usaha", icon: "store" },
          { href: "/umkm/status", label: "Akun & verifikasi", icon: "shield" },
          { href: "/#faq", label: "Bantuan & FAQ", icon: "file" },
        ]}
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
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <AppHeader
        home="/relawan"
        nav={[
          { href: "/relawan", label: "Beranda", icon: "home" },
          { href: "/relawan/proyek", label: "Cari proyek", icon: "search" },
          { href: "/relawan/undangan", label: "Undangan", icon: "inbox", badge: invites || undefined },
          { href: "/relawan/profil", label: "Profil saya", icon: "user" },
        ]}
        menu={[
          { href: "/relawan/onboarding", label: "Ubah data profil", icon: "edit" },
          { href: "/#cara-kerja", label: "Cara kerja", icon: "file" },
        ]}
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
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <AppHeader
        home="/admin"
        tag="Admin"
        nav={[{ href: "/admin", label: "Verifikasi UMKM", icon: "shield", badge: pending }]}
        menu={[]}
        user={{ name: me.user.full_name, email: me.user.email, roleLabel: "Admin Sokongin" }}
      />
      {children}
    </>
  );
}
