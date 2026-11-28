/** Server-side data access (Server Components only). Forwards the visitor's session
 * cookie to FastAPI and centralises the role checks every protected page runs. */

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Me, Meta, Role } from "./types";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8010";
const SESSION_COOKIE = "sokongin_session";

export class BackendDown extends Error {}

export async function serverFetch<T>(path: string): Promise<{ status: number; data: T | null }> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      headers: token ? { cookie: `${SESSION_COOKIE}=${token}` } : undefined,
      cache: "no-store",
    });
  } catch {
    throw new BackendDown(`Backend API is not reachable at ${API}`);
  }
  if (res.status >= 500) throw new BackendDown(`Backend API error ${res.status} on ${path}`);
  return { status: res.status, data: res.ok ? ((await res.json()) as T) : null };
}

/** The signed-in user, or null. Deduplicated per request. */
export const getMe = cache(async (): Promise<Me | null> => {
  if (!(await cookies()).get(SESSION_COOKIE)) return null;
  const { data } = await serverFetch<Me>("/api/auth/me");
  return data;
});

export const getMeta = cache(async (): Promise<Meta> => {
  const { data } = await serverFetch<Meta>("/api/meta");
  if (!data) throw new BackendDown("Could not load /api/meta");
  return data;
});

/** Page guard: signed in with this role, otherwise send the visitor where they belong.
 * Accounts whose email is not verified yet are sent to the code page, except where
 * `allowUnverified` is set (the UMKM "Data usaha" step comes before the code). */
export async function requireRole(role: Role, opts: { allowUnverified?: boolean } = {}): Promise<Me> {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.user.role !== role) redirect(me.home);
  if (!opts.allowUnverified && !me.user.email_verified && role !== "admin") redirect(me.home);
  return me;
}

/** Business owner who has finished registration (NIK/NIB sent, email verified). */
export async function requireUmkm(): Promise<Me & { umkm: NonNullable<Me["umkm"]> }> {
  const me = await requireRole("umkm", { allowUnverified: true });
  if (!me.umkm || me.umkm.verification === "none" || !me.user.email_verified) redirect(me.home);
  return me as Me & { umkm: NonNullable<Me["umkm"]> };
}

/** Fetch a protected resource; a lost session sends the user back to /login. */
export async function load<T>(path: string): Promise<T> {
  const { status, data } = await serverFetch<T>(path);
  if (status === 401) redirect("/login");
  if (status === 404 || !data) notFound();
  return data as T;
}
