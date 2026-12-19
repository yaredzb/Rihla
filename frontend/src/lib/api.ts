// Thin fetch wrapper around the FastAPI backend. Requests go to /api/* on the
// same origin; next.config.ts proxies them to the Python server.

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = unknown>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    method: body === undefined ? "GET" : "POST",
    cache: "no-store",
    credentials: "include",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let value: { detail?: unknown } | null = null;
  try {
    value = await res.json();
  } catch {
    // Non-JSON error page from the proxy, usually because the API is down.
  }
  if (!res.ok) {
    const detail = value?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? "Please check the highlighted details and try again."
          : res.status >= 500
            ? "The RIHLA service is not responding. Make sure the API server is running."
            : "Something went wrong. Please try again.";
    throw new ApiError(message, res.status);
  }
  return value as T;
}
