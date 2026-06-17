// shared/routes.ts

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

export function buildUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export const api = {
  get: (path: string) => fetch(buildUrl(path)).then(r => r.json()),
  post: (path: string, body: unknown) =>
    fetch(buildUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(r => r.json()),
  put: (path: string, body: unknown) =>
    fetch(buildUrl(path), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(r => r.json()),
  delete: (path: string) =>
    fetch(buildUrl(path), { method: "DELETE" }).then(r => r.json()),
};