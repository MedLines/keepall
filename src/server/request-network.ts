import "server-only";
import { isIP } from "node:net";

function networkAddress(address: string): string | null {
  const version = isIP(address);
  if (version === 4) return address;
  if (version !== 6 || address.includes("%")) return null;
  const canonical = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const mapped = canonical.match(/^::ffff:([0-9a-f]+):([0-9a-f]+)$/);
  if (mapped) {
    const value = [parseInt(mapped[1], 16), parseInt(mapped[2], 16)];
    return [value[0] >> 8, value[0] & 255, value[1] >> 8, value[1] & 255].join(".");
  }
  const [left, right] = canonical.split("::");
  const start = left ? left.split(":") : [];
  const end = right ? right.split(":") : [];
  const parts = right === undefined ? start : [...start, ...Array(8 - start.length - end.length).fill("0"), ...end];
  return `${parts.slice(0, 4).map(part => part.padStart(4, "0")).join(":")}::/64`;
}

/** The caller's IPv4 address or IPv6 /64, or null when no trusted source names it. */
export function requestNetwork(request: Request): string | null {
  if (process.env.VERCEL === "1") {
    // Vercel overwrites this header at its ingress. Never fall back to caller-selected IP headers.
    return networkAddress(request.headers.get("x-vercel-forwarded-for")?.trim() ?? "");
  }
  if (process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname)) {
    return "local-development";
  }
  return null;
}
