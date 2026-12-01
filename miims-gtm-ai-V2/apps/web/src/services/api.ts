import { apiBaseUrl } from "@/lib/config";
import { ApiError } from "@/types/domain";

// ─── Token storage ────────────────────────────────────────────────────────────

const TOKEN_KEY = "miims_access_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// ─── Fetch wrapper ────────────────────────────────────────────────────────────

interface FetchOptions extends RequestInit {
  auth?: boolean;
}

export class ApiResponseError extends Error {
  status: number;
  code: string;

  constructor(status: number, error: ApiError) {
    super(error.message);
    this.status = status;
    this.code = error.code;
    this.name = "ApiResponseError";
  }
}

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {}
): Promise<T> {
  const { auth = true, headers: extraHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(extraHeaders as Record<string, string>),
  };

  if (auth) {
    const token = getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...rest,
    headers,
  });

  if (!response.ok) {
    let errorBody: ApiError = { code: "UNKNOWN_ERROR", message: "Une erreur est survenue." };
    try {
      const json = (await response.json()) as {
        code?: string;
        message?: string;
        detail?: string | ApiError;
        details?: { loc?: (string | number)[]; msg?: string }[];
      };
      if (typeof json.detail === "string") {
        errorBody = { code: "SERVER_ERROR", message: json.detail };
      } else if (json.detail && typeof json.detail === "object") {
        errorBody = json.detail as ApiError;
      } else if (json.message) {
        const validationMessages = (json.details ?? [])
          .map((item) => {
            const field = item.loc?.filter((part) => part !== "body").join(".");
            return [field, item.msg].filter(Boolean).join(": ");
          })
          .filter(Boolean);
        errorBody = {
          code: json.code ?? "SERVER_ERROR",
          message: validationMessages.length
            ? `${json.message} ${validationMessages.join("; ")}`
            : json.message,
        };
      }
    } catch {
      // keep default error
    }
    throw new ApiResponseError(response.status, errorBody);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
