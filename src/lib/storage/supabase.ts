/**
 * Supabase Postgres — permanent records (see src/lib/storage/README.md).
 *
 * Server-only. Uses the secret (service-role) key, which bypasses Row Level
 * Security; never import this module from client components.
 *
 * Optional: without SUPABASE_URL and a secret key nothing is archived and
 * reads return null. Errors are swallowed (logged without details) so the
 * archive can never break a request.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ResearchResult } from "../intelligence/types";

const TABLE = "research_runs";
const TIMEOUT_MS = 4000;

/** What the research flow needs from durable storage (swappable in tests). */
export interface ResearchArchive {
  save(result: ResearchResult): Promise<void>;
  /** Newest run for this destination + config version that hasn't expired. */
  findValid(destination: string, configVersion: string, now: Date): Promise<ResearchResult | null>;
}

function clientFromEnv(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

const withTimeout = <T,>(p: PromiseLike<T>): Promise<T> =>
  Promise.race([Promise.resolve(p), new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS))]);

class SupabaseResearchArchive implements ResearchArchive {
  private readonly db: SupabaseClient;
  constructor(db: SupabaseClient) {
    this.db = db;
  }

  async save(r: ResearchResult): Promise<void> {
    try {
      const { error } = await withTimeout(
        this.db.from(TABLE).upsert({
          id: r.researchId,
          destination: r.destination,
          state: r.state,
          config_version: r.meta.configVersion,
          researched_at: r.researchedAt,
          expires_at: r.expiresAt,
          model: r.meta.model,
          search_calls: r.meta.searchCalls,
          experience_count: r.experiences.length,
          pulse_count: r.travelPulse.length,
          source_count: r.sources.length,
          result: r,
        }),
      );
      if (error) console.warn("[storage] research archive write failed:", error.code ?? "unknown");
    } catch {
      console.warn("[storage] research archive write failed: unreachable");
    }
  }

  async findValid(destination: string, configVersion: string, now: Date): Promise<ResearchResult | null> {
    try {
      const { data, error } = await withTimeout(
        this.db
          .from(TABLE)
          .select("result")
          .eq("destination", destination)
          .eq("config_version", configVersion)
          .gt("expires_at", now.toISOString())
          .order("researched_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      );
      if (error || !data) return null;
      return (data as { result: ResearchResult }).result;
    } catch {
      return null;
    }
  }
}

const g = globalThis as unknown as { __rhyeArchive?: ResearchArchive | null };

/** The configured archive, or null when Supabase isn't set up. */
export function researchArchive(): ResearchArchive | null {
  if (g.__rhyeArchive === undefined) {
    const db = clientFromEnv();
    g.__rhyeArchive = db ? new SupabaseResearchArchive(db) : null;
  }
  return g.__rhyeArchive;
}

/** Test helper: install a fake archive (or null for none). */
export function __setResearchArchive(archive: ResearchArchive | null): void {
  g.__rhyeArchive = archive;
}
