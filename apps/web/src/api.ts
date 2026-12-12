import type { components } from "./contracts/api";
import type { Layout } from "./contracts/layout";

const issued = new URLSearchParams(location.hash.slice(1)).get("token");
if (issued) {
  sessionStorage.setItem("studio-capability", issued);
  history.replaceState(null, "", location.pathname + "#editor");
}
const capability = sessionStorage.getItem("studio-capability");

export async function request(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  if (capability) headers.set("Authorization", "Bearer " + capability);
  const response = await fetch("/api" + path, { ...options, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new RequestError(body.message ?? "Studio request failed (" + response.status + ").", response.status);
  }
  return response;
}

class RequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function requestRender(query: string, layout: Layout, signal?: AbortSignal) {
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted();
    try {
      return await request("/render?" + query, body("POST", layout, signal));
    } catch (error) {
      if (!(error instanceof RequestError) || error.status !== 429 || attempt === 7) throw error;
      // An aborted browser request can leave its native render running briefly.
      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          signal?.removeEventListener("abort", abort);
          resolve();
        }, Math.min(1500, 200 * 2 ** attempt));
        function abort() { window.clearTimeout(timer); reject(signal?.reason); }
        signal?.addEventListener("abort", abort, { once: true });
        if (signal?.aborted) abort();
      });
    }
  }
}

export async function json<T>(path: string, options?: RequestInit): Promise<T> {
  return (await request(path, options)).json();
}

export function body(method: string, value: unknown, signal?: AbortSignal): RequestInit {
  return { method, signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) };
}

export async function download(response: Response, name: string) {
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export type Readiness = components["schemas"]["Readiness"];

