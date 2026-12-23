const APP_HOST = "thegrowingdisciples.com";
const RESERVED = new Set(["www", "api", "admin"]);

/**
 * Local development: `localhost` is the root site and `<slug>.localhost` (any port) is a church
 * subdomain, so church sign-in pages can be tested with `next dev`. Browsers resolve
 * `*.localhost` to 127.0.0.1 without any hosts-file entry. Production hosts are unaffected.
 */
const LOCAL_HOST = "localhost";

function isLocalHost(host: string): boolean {
  return host === LOCAL_HOST || host.endsWith(`.${LOCAL_HOST}`);
}

/** `:3000` on localhost when a port is set, otherwise "". */
function localPort(): string {
  if (typeof window === "undefined") return "";
  return window.location.port ? `:${window.location.port}` : "";
}

/** True when the page is served from localhost / `*.localhost`. Always false during the static build. */
function runningLocally(): boolean {
  return typeof window !== "undefined" && isLocalHost(window.location.hostname);
}

function slugFrom(host: string, base: string): string | null {
  if (!host.endsWith(`.${base}`)) return null;
  const sub = host.slice(0, host.length - base.length - 1);
  if (!sub || sub.includes(".") || RESERVED.has(sub)) return null;
  return sub;
}

export function getChurchSlugFromHost(): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname;
  if (isLocalHost(host)) return slugFrom(host, LOCAL_HOST);
  if (!host.endsWith(APP_HOST)) return null;
  const sub = host.slice(0, host.length - APP_HOST.length).replace(/\.$/, "");
  if (!sub || RESERVED.has(sub)) return null;
  return sub;
}

export function churchUrl(slug: string, path = "/"): string {
  if (runningLocally()) return `http://${slug}.${LOCAL_HOST}${localPort()}${path}`;
  return `https://${slug}.${APP_HOST}${path}`;
}

export function rootUrl(path = "/"): string {
  if (runningLocally()) return `http://${LOCAL_HOST}${localPort()}${path}`;
  return `https://${APP_HOST}${path}`;
}

/** Host shown for a church link, e.g. `grace.thegrowingdisciples.com` (or `grace.localhost:3000` in dev). */
export function churchHostLabel(slug: string): string {
  if (runningLocally()) return `${slug}.${LOCAL_HOST}${localPort()}`;
  return `${slug}.${APP_HOST}`;
}
