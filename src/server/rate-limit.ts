import { requestNetwork } from "./request-network";

/**
 * Best effort only: counts live in this server instance's memory. Vercel runs several instances and replaces them
 * freely, so the real ceiling is higher than `limit`. The firewall rule in docs/server-fetch-limits.md is what holds
 * across instances; this keeps one caller from tying up an instance.
 */
export function createRateLimiter(options: { limit: number; windowMs: number; maxNetworks?: number; now?: () => number }) {
  const { limit, windowMs, maxNetworks = 10_000, now = () => Date.now() } = options;
  // Oldest use first, so a full map drops the network that has been quiet the longest.
  const windows = new Map<string, { count: number; resetAt: number }>();

  return {
    /** Count one request. Returns 0 when it may go ahead, otherwise the seconds to wait. */
    take(network: string): number {
      const at = now();
      const current = windows.get(network);
      const window = current && current.resetAt > at ? current : { count: 0, resetAt: at + windowMs };
      windows.delete(network);
      if (windows.size >= maxNetworks) windows.delete(windows.keys().next().value!);
      windows.set(network, window);
      if (window.count >= limit) return Math.max(1, Math.ceil((window.resetAt - at) / 1000));
      window.count += 1;
      return 0;
    },
    get size() { return windows.size; },
  };
}

/**
 * For each preview route. A browser asks for two links at a time, so an import runs under this at the pace of the
 * sites it reads; several people behind one address share it, and a refused client waits and carries on.
 */
export const PREVIEW_RATE_LIMIT = { limit: 300, windowMs: 60_000 };

export type RateLimiter = ReturnType<typeof createRateLimiter>;

/** Callers we cannot tell apart (self-hosting without Vercel's trusted header) share one count. */
export function takeForRequest(limiter: RateLimiter, request: Request): number {
  return limiter.take(requestNetwork(request) ?? "unidentified");
}
