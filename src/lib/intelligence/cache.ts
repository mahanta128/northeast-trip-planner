/**
 * Minimal in-memory cache, in-flight de-duplication and rate limiting for the
 * research proof of concept.
 *
 * NOT DURABLE: on Vercel each serverless instance has its own memory, which
 * is lost on cold starts and not shared between instances. Before public
 * launch, replace with persistent storage (e.g. Supabase Postgres for research
 * results, Upstash Redis via the Vercel Marketplace for cache + rate limits).
 */
import type { ResearchResult } from "./types";

interface Store {
  results: Map<string, ResearchResult>;
  inflight: Map<string, Promise<ResearchResult>>;
  hits: Map<string, number[]>;
}

// Kept on globalThis so dev-server hot reloads don't wipe it.
const g = globalThis as unknown as { __rhyeResearchStore?: Store };
const store: Store = (g.__rhyeResearchStore ??= { results: new Map(), inflight: new Map(), hits: new Map() });

export function cacheKey(destination: string, configVersion: string): string {
  return `${configVersion}::${destination.trim().toLowerCase()}`;
}

export function getCached(key: string, now = Date.now()): ResearchResult | null {
  const r = store.results.get(key);
  if (!r) return null;
  if (Date.parse(r.expiresAt) <= now) {
    store.results.delete(key);
    return null;
  }
  return r;
}

export function setCached(key: string, result: ResearchResult): void {
  store.results.set(key, result);
}

/** Runs `fn` once per key at a time; concurrent callers share the same promise. Failures are not cached. */
export function dedupeInflight(key: string, fn: () => Promise<ResearchResult>): { promise: Promise<ResearchResult>; joined: boolean } {
  const existing = store.inflight.get(key);
  if (existing) return { promise: existing, joined: true };
  const promise = fn().finally(() => store.inflight.delete(key));
  store.inflight.set(key, promise);
  return { promise, joined: false };
}

/** Sliding one-hour window. Returns false when the bucket is full (and records nothing). */
export function takeRateLimit(bucket: string, limit: number, now = Date.now()): boolean {
  const windowStart = now - 60 * 60 * 1000;
  const recent = (store.hits.get(bucket) ?? []).filter((t) => t > windowStart);
  if (recent.length >= limit) {
    store.hits.set(bucket, recent);
    return false;
  }
  recent.push(now);
  store.hits.set(bucket, recent);
  return true;
}

/** Test helper. */
export function __resetResearchStore(): void {
  store.results.clear();
  store.inflight.clear();
  store.hits.clear();
}
