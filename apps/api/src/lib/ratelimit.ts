import type { MiddlewareHandler } from "hono";

/**
 * Simple in-memory sliding-window rate limiter keyed by client IP (cf-connecting-ip).
 *
 * NOTE: state lives in the Worker isolate, so limits are per-isolate (per colo / per instance),
 * not global. Good enough to blunt brute force for now; swap for Durable Objects / KV later.
 */
export function rateLimit({ limit = 10, windowMs = 60_000 }: { limit?: number; windowMs?: number } = {}): MiddlewareHandler {
  const hits = new Map<string, number[]>();

  return async (c, next) => {
    const ip = c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const now = Date.now();
    const cutoff = now - windowMs;

    const recent = (hits.get(ip) ?? []).filter((t) => t > cutoff);
    if (recent.length >= limit) {
      const retryAfter = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
      c.header("Retry-After", String(retryAfter));
      return c.json({ error: "Too many requests. Please try again shortly." }, 429);
    }
    recent.push(now);
    hits.set(ip, recent);

    // Opportunistic cleanup so the map can't grow without bound.
    if (hits.size > 5_000) {
      for (const [k, v] of hits) if (!v.some((t) => t > cutoff)) hits.delete(k);
    }

    await next();
  };
}
