import { createHash } from "node:crypto";

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/**
 * Rate-limit key for a visitor: a hash of the IP, so the address itself is
 * never stored (see /privacy). `scope` keeps each feature's counters separate.
 */
export function visitorKey(req: Request, scope = "research"): string {
  return `ip:${createHash("sha256").update(`rhinotrek-${scope}:${clientIp(req)}`).digest("hex").slice(0, 32)}`;
}
