import {
  AuthenticationError,
  AuthorizationError,
  ConfigurationRequiredError,
  ConnectionError,
  DanubeError,
  NotFoundError,
  RateLimitError,
  TimeoutError,
  ValidationError,
} from "./errors.js";
import { getApiKey, getBaseUrl } from "./config.js";
import { outputError } from "./output.js";
import { VERSION } from "./version.js";

export class ApiClient {
  constructor(
    private baseUrl: string,
    private apiKey?: string,
  ) {}

  private async request<T>(
    method: string,
    path: string,
    opts?: { body?: unknown; params?: Record<string, string | undefined>; noAuth?: boolean },
  ): Promise<T> {
    const url = new URL(path, this.baseUrl);
    if (opts?.params) {
      for (const [k, v] of Object.entries(opts.params)) {
        if (v !== undefined) url.searchParams.set(k, v);
      }
    }

    const headers: Record<string, string> = {
      "User-Agent": `danube-cli/${VERSION}`,
      "Content-Type": "application/json",
    };

    if (!opts?.noAuth && this.apiKey) {
      headers["danube-api-key"] = this.apiKey;
    }

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method,
        headers,
        body: opts?.body ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(60_000),
      });
    } catch (e: unknown) {
      if (e instanceof DOMException && e.name === "AbortError") {
        throw new TimeoutError(`Request timed out: ${method} ${path}`);
      }
      throw new ConnectionError(
        `Failed to connect to ${this.baseUrl}: ${e instanceof Error ? e.message : String(e)}`,
      );
    }

    if (response.ok) {
      const text = await response.text();
      if (!text) return undefined as T;
      return JSON.parse(text) as T;
    }

    // Parse error body
    let errorBody: Record<string, unknown> = {};
    try {
      errorBody = await response.json();
    } catch {
      // non-JSON error
    }
    const detail = (errorBody.detail as string) ?? (errorBody.message as string) ?? response.statusText;

    switch (response.status) {
      case 401:
        throw new AuthenticationError(detail);
      case 403:
        throw new AuthorizationError(detail);
      case 404:
        throw new NotFoundError(detail);
      case 412:
        throw new ConfigurationRequiredError(
          detail,
          errorBody.service_name as string | undefined,
          errorBody.service_id as string | undefined,
          errorBody.configuration_url as string | undefined,
        );
      case 422:
        throw new ValidationError(detail);
      case 429: {
        const retryAfter = response.headers.get("retry-after");
        throw new RateLimitError(detail, retryAfter ? parseInt(retryAfter) : undefined);
      }
      default:
        throw new DanubeError(`${response.status}: ${detail}`, response.status);
    }
  }

  async get<T>(path: string, params?: Record<string, string | undefined>): Promise<T> {
    return this.request<T>("GET", path, { params });
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, { body });
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }

  async put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PUT", path, { body });
  }

  async patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PATCH", path, { body });
  }

  async publicPost<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, { body, noAuth: true });
  }

  async publicGet<T>(path: string, params?: Record<string, string | undefined>): Promise<T> {
    return this.request<T>("GET", path, { params, noAuth: true });
  }
}

/**
 * Create an authenticated API client. Exits if no API key is available.
 */
export function getClient(flagApiKey?: string, profile: string = "default"): ApiClient {
  const apiKey = getApiKey(flagApiKey, profile);
  if (!apiKey) {
    outputError("not_authenticated", "No API key found. Run 'danube login' to authenticate.", {
      fix: "danube login",
    });
    process.exit(2);
  }
  return new ApiClient(getBaseUrl(profile), apiKey);
}

/**
 * Create a public (unauthenticated) API client.
 */
export function getPublicClient(profile: string = "default"): ApiClient {
  return new ApiClient(getBaseUrl(profile));
}
