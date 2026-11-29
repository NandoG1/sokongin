"use client";

import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import s from "./PendingLabel.module.css";

/** Label of a tab link that only changes the query string (?peran=, ?status=, ?tab=). Next.js
 * keeps the current page on screen for those navigations instead of showing loading.tsx, so
 * the clicked tab pulses until the new page is ready. Must be rendered inside the <Link>. */
export function PendingLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span className={s.label} data-pending={pending || undefined}>
      {children}
    </span>
  );
}
