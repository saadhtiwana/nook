import "server-only";

type ApiOptions = RequestInit & {
  token?: string;
  correlationId?: string | null;
  timeoutMs?: number;
  next?: { revalidate?: number };
};

// The free API server sleeps when idle and can take up to a minute to answer its first request.
export function apiFetch(path: string, options: ApiOptions = {}): Promise<Response> {
  const { token, correlationId, timeoutMs = 55_000, ...init } = options;
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) throw new Error("API_BASE_URL is not set");

  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (correlationId) headers.set("x-correlation-id", correlationId);

  return fetch(`${baseUrl.replace(/\/+$/, "")}/api/v1${path}`, {
    ...init,
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  });
}
