/**
 * Routes research results between the hot cache (Upstash Redis) and the
 * permanent archive (Supabase). See src/lib/storage/README.md.
 */
import { getCached, setCached } from "../intelligence/cache";
import type { ResearchResult } from "../intelligence/types";
import { researchArchive } from "./supabase";

/** Redis first; on a miss, the newest still-valid archived run, copied back into Redis. */
export async function readResearch(key: string, destination: string, configVersion: string, now = new Date()): Promise<ResearchResult | null> {
  const hot = await getCached(key, now.getTime());
  if (hot) return hot;
  const archived = await researchArchive()?.findValid(destination, configVersion, now);
  if (!archived || archived.destination !== destination || Date.parse(archived.expiresAt) <= now.getTime()) return null;
  await setCached(key, archived, now.getTime());
  return archived;
}

/** Cache for fast reads and archive permanently, in parallel. Neither failure blocks the response. */
export async function saveResearch(key: string, result: ResearchResult, now = new Date()): Promise<void> {
  await Promise.all([setCached(key, result, now.getTime()), researchArchive()?.save(result)]);
}
