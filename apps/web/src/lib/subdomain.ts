const APP_HOST = "thegrowingdisciples.com";
const RESERVED = new Set(["www", "api", "admin"]);

export function getChurchSlugFromHost(): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname;
  if (!host.endsWith(APP_HOST)) return null;
  const sub = host.slice(0, host.length - APP_HOST.length).replace(/\.$/, "");
  if (!sub || RESERVED.has(sub)) return null;
  return sub;
}

export function churchUrl(slug: string, path = "/"): string {
  return `https://${slug}.${APP_HOST}${path}`;
}

export function rootUrl(path = "/"): string {
  return `https://${APP_HOST}${path}`;
}
