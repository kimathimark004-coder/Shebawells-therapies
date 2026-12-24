const DEFAULT_SERVER_API_URL = "http://127.0.0.1:4000";
const DEFAULT_CLIENT_API_URL = "http://localhost:4000";

let warnedMissingProdServerUrl = false;
let warnedMissingProdClientUrl = false;

function normalizeUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

function assertHttpUrl(url: string, envHint: string): string {
  if (!/^https?:\/\//i.test(url)) {
    throw new Error(
      `Invalid ${envHint} "${url}". Expected an absolute http:// or https:// URL.`,
    );
  }
  return url;
}

export function getServerApiUrl(): string {
  const configured = process.env.API_URL_INTERNAL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return assertHttpUrl(normalizeUrl(configured), "API_URL_INTERNAL / NEXT_PUBLIC_API_URL");
  }
  if (process.env.DEPLOYMENT_ENV === "production" && !warnedMissingProdServerUrl) {
    warnedMissingProdServerUrl = true;
    console.error(
      `[api] Neither API_URL_INTERNAL nor NEXT_PUBLIC_API_URL is set in production. Falling back to ${DEFAULT_SERVER_API_URL}, which fails in Docker or multi-host deployments. Set API_URL_INTERNAL (e.g. http://api:4000).`,
    );
  }
  return DEFAULT_SERVER_API_URL;
}

export function getClientApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return assertHttpUrl(normalizeUrl(configured), "NEXT_PUBLIC_API_URL");
  }
  if (process.env.NODE_ENV === "production" && !warnedMissingProdClientUrl) {
    warnedMissingProdClientUrl = true;
    console.error(
      `[api] NEXT_PUBLIC_API_URL is not set in a production build. Falling back to ${DEFAULT_CLIENT_API_URL}. Set NEXT_PUBLIC_API_URL to your publicly reachable API origin before building.`,
    );
  }
  return DEFAULT_CLIENT_API_URL;
}

export class ApiError extends Error {
  readonly status: number;
  readonly url?: string;
  constructor(message: string, status: number, url?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.url = url;
  }
}

interface CauseDetails {
  code?: string;
  syscall?: string;
  address?: string;
  port?: number;
  message?: string;
  errors?: CauseDetails[];
}

function isConnectionRefused(error: unknown, depth = 0): boolean {
  if (depth > 4 || !error || typeof error !== "object") return false;
  const entry = error as CauseDetails & { cause?: unknown };
  if (entry.code === "ECONNREFUSED") return true;
  if (Array.isArray(entry.errors) && entry.errors.some((sub) => isConnectionRefused(sub, depth + 1))) {
    return true;
  }
  return isConnectionRefused(entry.cause, depth + 1);
}

export function describeApiError(error: unknown): string {
  if (error instanceof ApiError) {
    return `HTTP ${error.status}${error.url ? ` at ${error.url}` : ""}: ${error.message}`;
  }
  if (!(error instanceof Error)) return String(error);
  const cause = (error as Error & { cause?: unknown }).cause;
  const parts: string[] = [`${error.name}: ${error.message}`];
  const formatCause = (entry: CauseDetails): string => {
    const bits: string[] = [];
    if (entry.code) bits.push(`code=${entry.code}`);
    if (entry.syscall) bits.push(`syscall=${entry.syscall}`);
    if (entry.address) bits.push(`address=${entry.address}`);
    if (entry.port !== undefined) bits.push(`port=${entry.port}`);
    if (!bits.length && entry.message) bits.push(entry.message);
    return bits.join(" ");
  };
  let current: unknown = cause;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const typed = current as CauseDetails & { cause?: unknown };
    if (Array.isArray(typed.errors) && typed.errors.length > 0) {
      const nested = typed.errors.map(formatCause).filter(Boolean).join("; ");
      if (nested) parts.push(`cause=[${nested}]`);
      break;
    }
    const formatted = formatCause(typed);
    if (formatted) parts.push(`cause=(${formatted})`);
    current = typed.cause;
  }
  return parts.join(" | ");
}

export function logApiError(context: string, error: unknown): void {
  const details = describeApiError(error);
  if (isConnectionRefused(error)) {
    console.error(
      `${context}: ${details} | hint=Ensure the NestJS API is running (pnpm dev or pnpm dev:api), PostgreSQL is reachable, and API_URL_INTERNAL/API_PORT match.`,
    );
    return;
  }
  console.error(`${context}: ${details}`);
}

export async function apiGet<T>(path: string): Promise<T> {
  const baseUrl = getServerApiUrl();
  const url = `${baseUrl}/api${path}`;
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      throw new ApiError(`Request failed (${response.status}).`, response.status, url);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new Error(`API request failed for ${url}`, { cause: error });
  }
}

export async function apiGetClient<T>(
  path: string,
  options: { credentials?: RequestCredentials; signal?: AbortSignal } = {},
): Promise<T> {
  const url = `${getClientApiUrl()}/api${path}`;
  const response = await fetch(url, {
    credentials: options.credentials ?? "include",
    cache: "no-store",
    signal: options.signal,
  });
  if (!response.ok) {
    const message =
      response.status === 401
        ? "Your session has ended. Please sign in again."
        : `Request failed (${response.status}).`;
    throw new ApiError(message, response.status, url);
  }
  return response.json() as Promise<T>;
}

export async function apiRequest<T>(
  path: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
  idempotencyKey?: string,
): Promise<T> {
  const url = `${getClientApiUrl()}/api${path}`;
  const response = await fetch(url, {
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
    const data = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
    const message = Array.isArray(data?.message) ? data.message.join(" ") : data?.message;
    throw new ApiError(message || `Request failed (${response.status}).`, response.status, url);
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
