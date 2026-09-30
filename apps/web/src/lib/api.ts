import { authHeaders, getToken } from "./auth";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

async function req<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? authHeaders() : {}),
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.text();
  const data = body ? (() => { try { return JSON.parse(body); } catch { return body; } })() : null;
  if (!res.ok) throw new Error((data && data.error) || `Request failed: ${res.status}`);
  return data as T;
}

export const api = {
  get:  <T = any>(p: string)              => req<T>(p),
  post: <T = any>(p: string, body?: any)  => req<T>(p, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  put:  <T = any>(p: string, body?: any)  => req<T>(p, { method: "PUT",  body: body ? JSON.stringify(body) : undefined }),
  del:  <T = any>(p: string)              => req<T>(p, { method: "DELETE" }),
};
