type ApiFailure = { error: string; fields?: Record<string, string[]> };
export type ApiResult<T> = { ok: true; data: T } | ({ ok: false } & ApiFailure);

/** Sent to the whole page when the API says that nobody is logged in any more. See session-ended.tsx. */
export const SESSION_ENDED = "aasaas-session-ended";

/** Calls our own API from the browser and always returns a result that can be shown. */
export async function callApi<T>(method: "GET" | "POST" | "PUT" | "DELETE", url: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      // A file upload sets its own content type.
      headers: body === undefined || body instanceof FormData ? undefined : { "Content-Type": "application/json" },
      body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
    });
    if (response.status === 401) window.dispatchEvent(new Event(SESSION_ENDED));
    const data = response.status === 204 ? null : await response.json();
    return response.ok ? { ok: true, data } : { ok: false, ...data };
  } catch {
    return { ok: false, error: "We could not connect to Aasaas. Please check your connection and try again." };
  }
}
