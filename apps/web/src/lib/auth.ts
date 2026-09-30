"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export type Me = {
  sub: string;
  email: string;
  role: "admin" | "teacher" | "superadmin";
  churchId?: string;
  slug?: string;
  ageGroup?: string;
  iat?: number;
  exp?: number;
};

const TOKEN_KEY = "kss_token";

export function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(TOKEN_KEY) ?? "";
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function decodeToken(token: string): Me | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload as Me;
  } catch { return null; }
}

/* A token with a past `exp` is treated as logged out without waiting for the API to say so. */
export function isTokenExpired(decoded: Me | null): boolean {
  if (!decoded) return true;
  if (typeof decoded.exp !== "number") return false;
  return decoded.exp * 1000 <= Date.now();
}

/**
 * Login route for the current host. Both the root landing page and each church
 * subdomain render their sign-in form at `/` (app/page.tsx switches on
 * getChurchSlugFromHost() in lib/subdomain.ts), so the path is the same on every
 * host — kept here as the single place to change if church subdomains ever get a
 * dedicated /church-login route.
 */
export function loginPath(): string {
  return "/";
}

/* Error messages the API auth middleware returns with 401 (see apps/api/src/middleware/auth.ts). */
const AUTH_ERRORS = new Set(["Unauthorized", "Session expired", "Invalid token"]);

export function isAuthError(err: unknown): boolean {
  return err instanceof Error && AUTH_ERRORS.has(err.message);
}

/**
 * Shared session-expiry handler: called by lib/api.ts when an authenticated request
 * is rejected by the auth middleware. Clears the token and sends the user to the
 * login page for this host. Safe to call repeatedly — only redirects once.
 */
let redirecting = false;
export function handleUnauthorized(err?: unknown): boolean {
  if (typeof window === "undefined") return false;
  if (err !== undefined && !isAuthError(err)) return false;
  if (!getToken()) return false;
  clearToken();
  if (redirecting) return true;
  redirecting = true;
  const target = loginPath();
  if (window.location.pathname === target) window.location.reload();
  else window.location.replace(target);
  return true;
}

export function useAuth(requireRole?: Me["role"] | Me["role"][]) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Cross-subdomain handoff: if a token is passed via URL fragment (#token=...), store it and
    // strip the fragment immediately so the token never lingers in history / referrers.
    if (typeof window !== "undefined" && window.location.hash.startsWith("#token=")) {
      const passed = decodeURIComponent(window.location.hash.slice("#token=".length));
      history.replaceState(null, "", window.location.pathname + window.location.search);
      if (passed) setToken(passed);
    }

    const token = getToken();
    if (!token) { router.replace(loginPath()); return; }
    const decoded = decodeToken(token);
    if (!decoded || isTokenExpired(decoded)) { clearToken(); router.replace(loginPath()); return; }
    if (requireRole) {
      const allowed = Array.isArray(requireRole) ? requireRole : [requireRole];
      if (!allowed.includes(decoded.role)) { router.replace(loginPath()); return; }
    }
    setMe(decoded);
    setLoading(false);
  }, []);

  return { me, loading, logout: () => { clearToken(); router.replace(loginPath()); } };
}

export function authHeaders(): HeadersInit {
  return { Authorization: `Bearer ${getToken()}` };
}
