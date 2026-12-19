const SERVER_API_URL = (process.env.API_URL_INTERNAL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");
const CLIENT_API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${SERVER_API_URL}/api${path}`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw new ApiError(`Request failed (${response.status}).`, response.status);
  return response.json() as Promise<T>;
}

export async function apiGetClient<T>(path: string, options: { credentials?: RequestCredentials; signal?: AbortSignal } = {}): Promise<T> {
  const response = await fetch(`${CLIENT_API_URL}/api${path}`, {
    credentials: options.credentials ?? "include",
    cache: "no-store",
    signal: options.signal,
  });
  if (!response.ok) {
    const message =
      response.status === 401
        ? "Your session has ended. Please sign in again."
        : `Request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

export async function apiRequest<T>(path: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown, idempotencyKey?: string): Promise<T> {
  const response = await fetch(`${CLIENT_API_URL}/api${path}`, {
    method,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "fetch",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null) as { message?: string | string[] } | null;
    const message = Array.isArray(data?.message) ? data.message.join(" ") : data?.message;
    throw new ApiError(message || `Request failed (${response.status}).`, response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function formatDateTime(value: string, timezone = "Africa/Nairobi") {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(value));
}

export function formatDateOnly(isoDate: string, timezone = "Africa/Nairobi") {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat("en-KE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: timezone,
  }).format(new Date(Date.UTC(year, month - 1, day, 12, 0, 0)));
}
