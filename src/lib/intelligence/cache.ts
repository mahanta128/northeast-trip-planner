/**
 * Research cache, cross-instance run lock and rate limiting.
 *
 * Backend:
 * - Upstash Redis when KV_REST_API_URL + KV_REST_API_TOKEN (the names the
 *   Vercel Marketplace integration sets) or UPSTASH_REDIS_REST_URL +
 *   UPSTASH_REDIS_REST_TOKEN are present. Shared by every serverless instance.
 * - Otherwise an in-memory store (local development and tests only: on Vercel
 *   it is per-instance and lost on cold starts).
 *
 * Failure policy: if Redis is unreachable, cache reads count as misses and
 * rate-limit checks FAIL CLOSED (no paid research runs), so an outage can
 * never turn into unlimited spending.
 */
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { ResearchResult } from "./types";

const PREFIX = "rhye:research";
const HOUR_MS = 60 * 60 * 1000;

// ── Backend selection ────────────────────────────────────────────────────────

function redisFromEnv(): Redis | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token, automaticDeserialization: true });
}

interface MemoryStore {
  results: Map<string, ResearchResult>;
  locks: Map<string, number>; // key → expiry (ms)
  hits: Map<string, number[]>;
}

// Kept on globalThis so dev-server hot reloads don't wipe it.
const g = globalThis as unknown as {
  __rhyeResearchStore?: MemoryStore;
  __rhyeRedis?: Redis | null;
  __rhyeInflight?: Map<string, Promise<ResearchResult>>;
  __rhyeLimiters?: Map<string, Ratelimit>;
};
const memory: MemoryStore = (g.__rhyeResearchStore ??= { results: new Map(), locks: new Map(), hits: new Map() });
const inflight: Map<string, Promise<ResearchResult>> = (g.__rhyeInflight ??= new Map());
const limiters: Map<string, Ratelimit> = (g.__rhyeLimiters ??= new Map());

function redis(): Redis | null {
  if (g.__rhyeRedis === undefined) g.__rhyeRedis = redisFromEnv();
  return g.__rhyeRedis;
}

export function cacheBackend(): "redis" | "memory" {
  return redis() ? "redis" : "memory";
}

// ── Results cache ────────────────────────────────────────────────────────────

export function cacheKey(destination: string, configVersion: string): string {
  return `${configVersion}::${destination.trim().toLowerCase()}`;
}

const resultKey = (key: string) => `${PREFIX}:result:${key}`;

export async function getCached(key: string, now = Date.now()): Promise<ResearchResult | null> {
  const r = redis();
  let result: ResearchResult | null = null;
  if (r) {
    try {
      result = await r.get<ResearchResult>(resultKey(key));
    } catch {
      return null; // treat as a miss; fresh runs are still gated by the (fail-closed) rate limit
    }
  } else {
    result = memory.results.get(key) ?? null;
  }
  if (!result) return null;
  if (Date.parse(result.expiresAt) <= now) {
    if (!r) memory.results.delete(key);
    return null;
  }
  return result;
}

export async function setCached(key: string, result: ResearchResult, now = Date.now()): Promise<void> {
  const ttlSeconds = Math.max(1, Math.ceil((Date.parse(result.expiresAt) - now) / 1000));
  const r = redis();
  if (r) {
    try {
      await r.set(resultKey(key), result, { ex: ttlSeconds });
    } catch {
      /* result still returned to this client; just not cached */
    }
    return;
  }
  memory.results.set(key, result);
}

// ── Run de-duplication ───────────────────────────────────────────────────────

/** Same-instance: concurrent callers share one promise. Failures are not cached. */
export function dedupeInflight(key: string, fn: () => Promise<ResearchResult>): { promise: Promise<ResearchResult>; joined: boolean } {
  const existing = inflight.get(key);
  if (existing) return { promise: existing, joined: true };
  const promise = fn().finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return { promise, joined: false };
}

const lockKey = (key: string) => `${PREFIX}:lock:${key}`;

export type LockClaim = { ok: true; token: string } | { ok: false; reason: "held" | "unavailable" };

/**
 * Cross-instance: claims the right to run research for `key` for `ttlSeconds`.
 * "held" means another instance is already running it; "unavailable" means
 * Redis couldn't be reached (no run, consistent with fail-closed limits).
 */
export async function acquireRunLock(key: string, ttlSeconds: number, now = Date.now()): Promise<LockClaim> {
  const token = `${now}-${Math.random().toString(36).slice(2)}`;
  const r = redis();
  if (r) {
    try {
      return (await r.set(lockKey(key), token, { nx: true, ex: ttlSeconds })) === "OK" ? { ok: true, token } : { ok: false, reason: "held" };
    } catch {
      return { ok: false, reason: "unavailable" };
    }
  }
  const held = memory.locks.get(key);
  if (held && held > now) return { ok: false, reason: "held" };
  memory.locks.set(key, now + ttlSeconds * 1000);
  return { ok: true, token };
}

const RELEASE_SCRIPT = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`;

export async function releaseRunLock(key: string, token: string): Promise<void> {
  const r = redis();
  if (r) {
    try {
      await r.eval(RELEASE_SCRIPT, [lockKey(key)], [token]); // only delete our own lock
    } catch {
      /* lock expires on its own */
    }
    return;
  }
  memory.locks.delete(key);
}

// ── Rate limiting ────────────────────────────────────────────────────────────

/**
 * Sliding window ("hour" or "day"). Returns false when the bucket is full, and
 * also when Redis can't be reached (fail closed: never allow unmetered paid runs).
 */
export async function takeRateLimit(bucket: string, limit: number, window: "hour" | "day" = "hour", now = Date.now()): Promise<boolean> {
  const r = redis();
  if (r) {
    const id = `${limit}:${window}`;
    let limiter = limiters.get(id);
    if (!limiter) {
      limiter = new Ratelimit({ redis: r, limiter: Ratelimit.slidingWindow(limit, window === "day" ? "1 d" : "1 h"), prefix: `${PREFIX}:rl:${window}`, analytics: false });
      limiters.set(id, limiter);
    }
    try {
      return (await limiter.limit(bucket)).success;
    } catch {
      return false;
    }
  }
  const key = `${window}:${bucket}`;
  const windowStart = now - (window === "day" ? 24 * HOUR_MS : HOUR_MS);
  const recent = (memory.hits.get(key) ?? []).filter((t) => t > windowStart);
  if (recent.length >= limit) {
    memory.hits.set(key, recent);
    return false;
  }
  recent.push(now);
  memory.hits.set(key, recent);
  return true;
}

/** Test helper (in-memory backend only). */
export function __resetResearchStore(): void {
  memory.results.clear();
  memory.locks.clear();
  memory.hits.clear();
  inflight.clear();
}

// ── Small JSON cache for other features (e.g. flight fares) ─────────────────

const kvMemory: Map<string, { value: unknown; expires: number }> =
  ((globalThis as unknown as { __rhyeKv?: Map<string, { value: unknown; expires: number }> }).__rhyeKv ??= new Map());

/** Reads a JSON value cached under `rhye:<key>`; a Redis error counts as a miss. */
export async function kvGet<T>(key: string, now = Date.now()): Promise<T | null> {
  const r = redis();
  if (r) {
    try { return ((await r.get<T>(`rhye:${key}`)) ?? null); } catch { return null; }
  }
  const hit = kvMemory.get(key);
  if (!hit || hit.expires <= now) { kvMemory.delete(key); return null; }
  return hit.value as T;
}

/** Caches a JSON value under `rhye:<key>` for `ttlSeconds`; failures are ignored (the cache is optional). */
export async function kvSet(key: string, value: unknown, ttlSeconds: number, now = Date.now()): Promise<void> {
  const r = redis();
  if (r) {
    try { await r.set(`rhye:${key}`, value, { ex: Math.max(1, Math.round(ttlSeconds)) }); } catch { /* optional */ }
    return;
  }
  kvMemory.set(key, { value, expires: now + ttlSeconds * 1000 });
}

/** Test helper (in-memory backend only). */
export function __resetKv(): void {
  kvMemory.clear();
}
