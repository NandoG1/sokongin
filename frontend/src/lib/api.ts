/** Browser-side calls to the API. Same origin (/api is rewritten to FastAPI), so the
 * HttpOnly session cookie is sent automatically. */

export class ApiError extends Error {
  status: number;
  field: string | null;

  constructor(status: number, message: string, field: string | null = null) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

type Body = Record<string, unknown> | unknown[] | FormData | undefined;

export async function api<T>(path: string, init: { method?: string; body?: Body } = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? (init.body ? "POST" : "GET"),
      headers: isForm || !init.body ? undefined : { "Content-Type": "application/json" },
      body: isForm ? (init.body as FormData) : init.body ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(0, "Tidak bisa terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.");
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const d = data?.detail;
    const message =
      typeof d === "object" && d?.message
        ? d.message
        : res.status >= 500
          ? "Server sedang bermasalah. Coba lagi sebentar lagi."
          : "Permintaan tidak bisa diproses.";
    throw new ApiError(res.status, message, typeof d === "object" ? (d?.field ?? null) : null);
  }
  return data as T;
}
