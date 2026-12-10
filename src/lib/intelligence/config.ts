/**
 * Research limits and pilot scope. Change the version when prompts, schema
 * or limits change, so cached results from older configurations aren't reused.
 */
export const RESEARCH_CONFIG = {
  version: "experiences-v1.4",
  /** gpt-4.1-mini supports the Responses API web_search tool (verified Dec 2026). */
  model: process.env.RESEARCH_MODEL?.trim() || "gpt-4.1-mini",
  maxSearchCalls: 5,
  discoveryMaxOutputTokens: 3500,
  extractionMaxOutputTokens: 4000,
  discoveryTimeoutMs: 90_000,
  extractionTimeoutMs: 60_000,
  maxExperiences: 12,
  maxPulseItems: 5,
  maxSources: 40,
  cacheTtlMs: 24 * 60 * 60 * 1000,
  /** Travel Pulse only keeps items with dated evidence inside this window (or upcoming events). */
  pulseWindowDays: 365,
  /** Reports dated within this many days count as recent; older ones are labelled "Earlier report". */
  pulseRecentDays: 90,
  /** Per client IP / per server instance, counting only fresh (uncached) research runs. */
  rateLimit: { perIpPerHour: 4, globalPerHour: 20 },
  maxInputLength: 60,
} as const;

/** Northeast states in scope for the long term; only Meghalaya is enabled for the pilot. */
export const RESEARCH_STATES = [
  "Assam", "Arunachal Pradesh", "Meghalaya", "Nagaland", "Manipur", "Mizoram", "Tripura", "Sikkim",
] as const;

/** Pilot search targets (canonical catalogue names). These are where research may run — not results. */
export const PILOT_DESTINATIONS: Record<string, { state: string; searchName: string }> = {
  Shillong: { state: "Meghalaya", searchName: "Shillong" },
  Cherrapunji: { state: "Meghalaya", searchName: "Sohra (Cherrapunji)" },
  Dawki: { state: "Meghalaya", searchName: "Dawki" },
  Nongjrong: { state: "Meghalaya", searchName: "Nongjrong" },
  Mawlynnong: { state: "Meghalaya", searchName: "Mawlynnong" },
  "Wari Chora": { state: "Meghalaya", searchName: "Wari Chora (Warichora)" },
};
