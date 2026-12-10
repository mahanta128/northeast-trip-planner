/**
 * Research limits and scope. Change the version when prompts, schema
 * or limits change, so cached results from older configurations aren't reused.
 */
export const RESEARCH_CONFIG = {
  version: "experiences-v1.5",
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
  /**
   * Counting only fresh (uncached, paid) research runs, shared across all
   * servers via Redis. The daily cap bounds worst-case spend at roughly
   * 100 × $0.05–0.10 ≈ $5–10 a day.
   */
  rateLimit: { perIpPerHour: 4, globalPerHour: 20, globalPerDay: 100 },
  maxInputLength: 60,
} as const;

/**
 * Search names that read better than the catalogue name. Research covers every
 * destination in the Northeast catalogue (src/lib/places/northeast.ts) and the
 * eight states themselves; this only adjusts what is searched for.
 */
export const SEARCH_NAMES: Record<string, string> = {
  Cherrapunji: "Sohra (Cherrapunji)",
  "Wari Chora": "Wari Chora (Warichora)",
  Aalo: "Aalo (Along)",
  Mechuka: "Mechuka (Menchukha)",
  Gyalshing: "Gyalshing (Geyzing)",
  Siaha: "Siaha (Saiha)",
  Phawngpui: "Phawngpui (Blue Mountain)",
  "Umiam Lake": "Umiam Lake (Barapani)",
};

export function searchNameFor(destination: string): string {
  return SEARCH_NAMES[destination] ?? destination;
}
