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
};

export function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("kss_token") ?? "";
}

export function setToken(token: string) {
  localStorage.setItem("kss_token", token);
}

export function clearToken() {
  localStorage.removeItem("kss_token");
}

function decodeToken(token: string): Me | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload as Me;
  } catch { return null; }
}

export function useAuth(requireRole?: Me["role"] | Me["role"][]) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Cross-subdomain handoff: if a token is passed via URL fragment (#token=...), store it and clean the URL
    if (typeof window !== "undefined" && window.location.hash.startsWith("#token=")) {
      const passed = decodeURIComponent(window.location.hash.slice("#token=".length));
      if (passed) setToken(passed);
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }

    const token = getToken();
    if (!token) { router.replace("/"); return; }
    const decoded = decodeToken(token);
    if (!decoded) { clearToken(); router.replace("/"); return; }
    if (requireRole) {
      const allowed = Array.isArray(requireRole) ? requireRole : [requireRole];
      if (!allowed.includes(decoded.role)) { router.replace("/"); return; }
    }
    setMe(decoded);
    setLoading(false);
  }, []);

  return { me, loading, logout: () => { clearToken(); router.replace("/"); } };
}

export function authHeaders(): HeadersInit {
  return { Authorization: `Bearer ${getToken()}` };
}
