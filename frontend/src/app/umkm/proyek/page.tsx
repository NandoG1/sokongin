import type { Metadata } from "next";
import { LockedFeature } from "@/components/umkm/LockedFeature";
import { requireUmkm } from "@/lib/server";

export const metadata: Metadata = { title: "Proyek saya" };

export default async function ProjectsPage() {
  const me = await requireUmkm();
  return <LockedFeature me={me} title="Proyek saya" />;
}
