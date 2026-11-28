import type { Metadata } from "next";
import { LockedFeature } from "@/components/umkm/LockedFeature";
import { requireUmkm } from "@/lib/server";

export const metadata: Metadata = { title: "Permintaan baru" };

export default async function NewRequestPage() {
  const me = await requireUmkm();
  return <LockedFeature me={me} title="Permintaan bantuan" />;
}
