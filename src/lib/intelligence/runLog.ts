import { RESEARCH_CONFIG } from "./config";
import type { RunOutcome } from "./experienceResearch";

/**
 * One structured log line per research request, so the deployment's runtime
 * logs show what happened: where the result came from, how long it took and
 * what it found. Deliberately excludes IP addresses, keys, search queries,
 * page content and error messages.
 */
export interface ResearchRunLog {
  event: "research_run";
  version: string;
  destination: string | null;
  state: string | null;
  /** cache | other_run | fresh_saved | fresh_empty, or the error code (rate_limited, timeout, ...). */
  outcome: string;
  ms: number;
  searchCalls?: number;
  experiences?: number;
  pulse?: number;
  sources?: number;
  detail?: string;
}

export function researchRunLog(outcome: RunOutcome, ms: number): ResearchRunLog {
  const base = { event: "research_run" as const, version: RESEARCH_CONFIG.version, ms: Math.round(ms) };
  if (!outcome.ok) {
    return {
      ...base,
      destination: outcome.coverage?.destination ?? null,
      state: outcome.coverage?.state ?? null,
      outcome: outcome.code,
      ...(outcome.detail ? { detail: outcome.detail } : {}),
    };
  }
  const r = outcome.result;
  const fresh = outcome.source === "fresh";
  return {
    ...base,
    destination: r.destination,
    state: r.state,
    // Fresh runs with experiences are saved to Redis and Supabase; empty ones aren't kept.
    outcome: fresh ? (r.experiences.length > 0 ? "fresh_saved" : "fresh_empty") : outcome.source,
    searchCalls: fresh ? r.meta.searchCalls : 0,
    experiences: r.experiences.length,
    pulse: r.travelPulse.length,
    sources: r.sources.length,
  };
}

export function logResearchRun(outcome: RunOutcome, ms: number): void {
  const text = `[research] ${JSON.stringify(researchRunLog(outcome, ms))}`;
  if (outcome.ok) console.info(text);
  else console.warn(text);
}
