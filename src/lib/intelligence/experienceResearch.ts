/**
 * Bounded experience-research workflow (no open-ended agent loop):
 *   1 understand  → coverage check (known Northeast destination or state)
 *   2 discover    → two focused web-search calls in parallel (guide + recent/upcoming), capped tool calls
 *   3 extract     → one structured-output call
 *   4–6 validate, de-duplicate, classify → assembleResult (server-side rules)
 *   7 store       → Upstash cache (24 h) + Supabase archive (permanent)
 *   8 present     → validated ResearchResult
 * Three provider calls per fresh run (four at most: the guide search is
 * re-tried once only if it returns no citations); it always terminates
 * with a result or an error. Failures are never cached and never replaced with
 * made-up results.
 */
import { randomUUID } from "node:crypto";
import { RESEARCH_CONFIG, searchNameFor } from "./config";
import { checkCoverage } from "./coverage";
import { acquireRunLock, cacheKey, dedupeInflight, releaseRunLock } from "./cache";
import { readResearch, saveResearch } from "../storage/research";
import { mergeDiscoveries, ResearchProviderError, type ResearchProvider } from "./researchProvider";
import { assembleResult } from "./validation";
import type { CoverageCheck, ResearchResult, ResearchStage } from "./types";

export type RunOutcome =
  | {
      ok: true; result: ResearchResult; cached: boolean;
      /** Where the result came from: the saved cache, another request's run, or a new (paid) run. */
      source: "cache" | "other_run" | "fresh";
    }
  | {
      ok: false; code: string; error: string; coverage?: CoverageCheck;
      /** For logs only, never shown to users: the class (and HTTP status) of an unexpected error. */
      detail?: string;
    };

export async function lookupCachedResearch(destination: unknown, state?: unknown, now = new Date()): Promise<{ coverage: CoverageCheck; result: ResearchResult | null }> {
  const coverage = checkCoverage(destination, state);
  if (coverage.status !== "covered") return { coverage, result: null };
  const destinationName = coverage.destination!;
  return { coverage, result: await readResearch(cacheKey(destinationName, RESEARCH_CONFIG.version), destinationName, RESEARCH_CONFIG.version, now) };
}

/** A run lock outlives the longest possible run (route maxDuration is 180 s). */
const RUN_LOCK_SECONDS = 200;

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(t); resolve(); }, { once: true });
  });

export async function runExperienceResearch(opts: {
  destination: unknown;
  state?: unknown;
  provider: () => ResearchProvider;
  onStage?: (s: ResearchStage) => void;
  /** Called only when a fresh (paid) run is about to start; return false to refuse (rate limit). */
  allowFreshRun?: () => boolean | Promise<boolean>;
  signal?: AbortSignal;
  now?: () => Date;
  /** How long to wait for another instance's run, and how often to check (tests shorten these). */
  waitForOtherRunMs?: number;
  pollMs?: number;
}): Promise<RunOutcome> {
  const now = opts.now ?? (() => new Date());
  const stage = opts.onStage ?? (() => {});
  stage("checking");

  const coverage = checkCoverage(opts.destination, opts.state);
  if (coverage.status !== "covered") return { ok: false, code: coverage.status, error: coverage.message, coverage };
  const destination = coverage.destination!;
  const state = coverage.state!;
  const key = cacheKey(destination, RESEARCH_CONFIG.version);

  const cached = await readResearch(key, destination, RESEARCH_CONFIG.version, now());
  if (cached) return { ok: true, result: cached, cached: true, source: "cache" };

  let fromOtherInstance = false;
  const { promise, joined } = dedupeInflight(key, async () => {
    // Another instance may already be researching this destination: wait for its cached result instead of paying twice.
    const claim = await acquireRunLock(key, RUN_LOCK_SECONDS);
    if (!claim.ok) {
      if (claim.reason === "unavailable") {
        throw new ResearchProviderError("Research is temporarily unavailable. Please try again later.", "unavailable");
      }
      stage("waiting");
      const deadline = Date.now() + (opts.waitForOtherRunMs ?? 150_000);
      while (Date.now() < deadline && !opts.signal?.aborted) {
        await sleep(opts.pollMs ?? 3000, opts.signal);
        const shared = await readResearch(key, destination, RESEARCH_CONFIG.version, now());
        if (shared) { fromOtherInstance = true; return shared; }
      }
      throw new ResearchProviderError("Research for this destination is already in progress. Please try again in a minute.", "in_progress");
    }
    try {
      if (opts.allowFreshRun && !(await opts.allowFreshRun())) {
        throw new ResearchProviderError("Too many research requests right now. Please try again later.", "rate_limited");
      }
      return await freshRun();
    } finally {
      await releaseRunLock(key, claim.token);
    }
  });
  if (joined) stage("waiting");

  async function freshRun(): Promise<ResearchResult> {
    // A shared run isn't tied to one client's connection: it finishes and is cached even if that client leaves.
    const controller = new AbortController();
    const provider = opts.provider();
    const today = now().toISOString().slice(0, 10);
    stage("discovering");
    const base = { searchName: searchNameFor(destination), state, today };
    const guideRun = async () => {
      try {
        return await provider.discover({ ...base, facet: "guide" }, controller.signal);
      } catch (e) {
        // Exactly one re-try, and only when search came back without citations (seen occasionally in testing).
        if (!(e instanceof ResearchProviderError) || e.code !== "bad_output") throw e;
        return provider.discover({ ...base, facet: "guide" }, controller.signal);
      }
    };
    // The "recent" search is optional: nothing recent and dated is a valid outcome, never filled in.
    const recentRun = provider.discover({ ...base, facet: "recent" }, controller.signal).then(
      (r) => ({ ok: true as const, r }),
      () => ({ ok: false as const }),
    );
    const [guide, recent] = await Promise.all([guideRun(), recentRun]);
    const found = mergeDiscoveries(recent.ok ? [guide, recent.r] : [guide]);
    const discoveryWarnings = recent.ok ? [] : ["The search for recent updates and events didn't return cited results."];
    stage("extracting");
    const extraction = await provider.extract({ destination, state, today, notes: found.notes, sources: found.citedSources }, controller.signal);
    stage("organising");
    const result = assembleResult({
      destination, state, citedSources: found.citedSources, extraction,
      model: provider.model, searchCalls: found.searchCalls, now: now(), researchId: randomUUID(),
    });
    result.warnings.push(...discoveryWarnings);
    if (result.experiences.length > 0) await saveResearch(key, result, now()); // Redis + Supabase; empty runs aren't kept
    return result;
  }

  try {
    const result = await promise;
    return { ok: true, result, cached: fromOtherInstance, source: joined || fromOtherInstance ? "other_run" : "fresh" };
  } catch (e) {
    if (e instanceof ResearchProviderError) {
      return { ok: false, code: e.code, error: e.message };
    }
    return { ok: false, code: "provider_error", error: "Research failed. Please try again later.", detail: errorDetail(e) };
  }
}

/** Error class and HTTP status only: messages can echo request content, so they are never logged. */
function errorDetail(e: unknown): string {
  if (!(e instanceof Error)) return typeof e;
  const status = (e as { status?: unknown }).status;
  return typeof status === "number" ? `${e.name} ${status}` : e.name;
}
