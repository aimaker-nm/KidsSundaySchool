import type { Env } from "../index";

const DEFAULT_BASE = "https://thegrowingdisciples.com";

/**
 * Base URL for links we put in emails. Never derived from the request (Origin/Host can be
 * spoofed); always from the APP_BASE_URL var. With a church slug, returns the church subdomain:
 * https://{slug}.thegrowingdisciples.com
 */
export function appUrl(env: Pick<Env, "APP_BASE_URL">, churchSlug?: string | null): string {
  let base: URL;
  try {
    base = new URL(env.APP_BASE_URL || DEFAULT_BASE);
  } catch {
    base = new URL(DEFAULT_BASE);
  }
  const slug = (churchSlug ?? "").trim().toLowerCase();
  if (slug && /^[a-z0-9-]+$/.test(slug)) {
    base.hostname = `${slug}.${base.hostname}`;
  }
  return base.origin;
}
