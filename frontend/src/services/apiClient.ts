import type { ApiErrorEnvelope } from "../types/auth";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export type TokenProvider = (forceRefresh?: boolean) => Promise<string | null>;

const rawApiBase = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");
const API_BASE_URL =
  rawApiBase && !rawApiBase.startsWith("http://") && !rawApiBase.startsWith("https://")
    ? `https://${rawApiBase}`
    : rawApiBase;

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
    getToken: TokenProvider;
    retryOnUnauthorized?: boolean;
  }
): Promise<T> {
  const { method = "GET", body, getToken, retryOnUnauthorized = true } = options;

  const execute = async (forceRefresh: boolean): Promise<Response> => {
    const token = await getToken(forceRefresh);
    if (!token) {
      throw new ApiError(
        401,
        "auth_missing_token",
        "No active Firebase session token is available. Please sign in again."
      );
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };

    const init: RequestInit = {
      method,
      headers,
    };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }

    return fetch(buildApiUrl(path), init);
  };

  let response: Response;
  try {
    response = await execute(false);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      0,
      "backend_unreachable",
      "Cannot reach the HEMO LINK AI server right now. If the server is starting up, please wait a few seconds and try again."
    );
  }

  // Refresh Firebase ID Token once on 401 to recover seamlessly from expiry.
  if (response.status === 401 && retryOnUnauthorized) {
    response = await execute(true);
  }

  if (!response.ok) {
    let envelope: ApiErrorEnvelope | null = null;
    try {
      envelope = (await response.json()) as ApiErrorEnvelope;
    } catch {
      envelope = null;
    }

    const code = envelope?.error?.code ?? `http_${response.status}`;
    const message =
      envelope?.error?.message ??
      `Request failed with status ${response.status}.`;
    throw new ApiError(response.status, code, message);
  }

  return (await response.json()) as T;
}
