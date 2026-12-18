/**
 * Shared SerpApi client for Flights, Hotels and Places (server-only).
 *
 * Every live search goes through cachedSearch, which:
 * - serves the persistent cache first (Upstash Redis when configured, else
 *   in-memory) — cached answers spend nothing;
 * - joins identical requests already in flight instead of searching twice;
 * - spends a search only within the site's limits: a daily cap
 *   (SERPAPI_DAILY_LIMIT) and a monthly cap (SERPAPI_MONTHLY_LIMIT, default
 *   250: the plan's monthly allowance), so the plan never needs upgrading;
 * - stops searching for an hour once SerpApi says the account has run out;
 * - emails an alert (see lib/alerts/email.ts) once a month when the monthly
 *   cap is reached or SerpApi reports the plan used up.
 * The API key stays on the server and never appears in results or errors.
 */
import { kvGet, kvSet, takeRateLimit } from "../intelligence/cache";
import { sendAlertEmail } from "../alerts/email";

const ENDPOINT = "https://serpapi.com/search.json";
const TIMEOUT_MS = 20_000;
const EXHAUSTED_KEY = "serp:exhausted";
const EXHAUSTED_TTL_S = 60 * 60;
const USAGE_TTL_S = 40 * 24 * 60 * 60;
const EMPTY_TTL_S = 60 * 60; // "no results" is remembered briefly
const ALERT_TTL_S = 40 * 24 * 60 * 60;

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export type SerpFailure =
  | { status: "unavailable"; message: string }
  /** The site's own daily or monthly limit, or the SerpApi plan, is used up. */
  | { status: "limit"; message: string };

export const MESSAGES = {
  unavailable: "Live results aren't available right now. Please try again later.",
  limit: "Live search has reached Rhinotrek's usage limit for now. Please try again later.",
} as const;

function posInt(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}
export const monthlyLimit = () => posInt(process.env.SERPAPI_MONTHLY_LIMIT, 250);
export const dailyLimit = () => posInt(process.env.SERPAPI_DAILY_LIMIT, 25);

export function serpApiConfigured(): boolean {
  return Boolean(process.env.SERPAPI_API_KEY?.trim());
}

/** Calendar month in India, e.g. "2026-12", for the monthly counter. */
const istMonth = (now: number) => new Date(now + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 7);

/** Searches Rhinotrek has spent this month (its own count; SerpApi's Account API is the authority). */
export async function searchesThisMonth(now = Date.now()): Promise<number> {
  return (await kvGet<number>(`serp:usage:${istMonth(now)}`, now)) ?? 0;
}

/** Claims one search from the budget, or says why it can't. */
async function takeSearch(now: number): Promise<"ok" | "limit"> {
  if (await kvGet<boolean>(EXHAUSTED_KEY, now)) return "limit";
  const used = await searchesThisMonth(now);
  if (used >= monthlyLimit()) return "limit";
  if (!(await takeRateLimit("serpapi:searches", dailyLimit(), "day", now))) return "limit";
  await kvSet(`serp:usage:${istMonth(now)}`, used + 1, USAGE_TTL_S, now);
  if (used + 1 >= monthlyLimit()) await alertOncePerMonth("limit", used + 1, now);
  return "ok";
}

/**
 * Emails support@rhinotrek.in once per month per reason: when Rhinotrek's own
 * monthly cap is reached ("limit"), or when SerpApi says the plan has run out
 * before that ("exhausted"). The flag is set first, so concurrent searches
 * can't send duplicates.
 */
async function alertOncePerMonth(reason: "limit" | "exhausted", used: number, now: number): Promise<void> {
  const month = istMonth(now);
  const flag = `serp:alerted:${reason}:${month}`;
  if (await kvGet<boolean>(flag, now)) return;
  await kvSet(flag, true, ALERT_TTL_S, now);
  const limit = monthlyLimit();
  const subject =
    reason === "limit"
      ? `Rhinotrek: SerpApi monthly limit reached (${used}/${limit}, ${month})`
      : `Rhinotrek: SerpApi says the plan's searches have run out (${month})`;
  const text = [
    reason === "limit"
      ? `Rhinotrek has used ${used} of its ${limit} SerpApi searches for ${month} (India time).`
      : `SerpApi refused a search because the account's searches have run out. Rhinotrek's own count for ${month} is ${used} of ${limit}.`,
    "",
    "Live flight, hotel and top-sights searches are paused until the new month starts (1st, India time). Cached results are still shown.",
    "To allow more, raise SERPAPI_MONTHLY_LIMIT on Vercel (and the SerpApi plan if needed).",
    "",
    "Check usage: https://serpapi.com/manage-api-key",
  ].join("\n");
  await sendAlertEmail(subject, text);
}

type Outcome = { kind: "ok"; body: Record<string, unknown> } | { kind: "empty" } | { kind: "exhausted" } | { kind: "error" };

async function callSerpApi(params: Record<string, string>, fetchImpl: FetchLike): Promise<Outcome> {
  const key = process.env.SERPAPI_API_KEY?.trim();
  if (!key) return { kind: "error" };
  let res: Response;
  let body: Record<string, unknown>;
  try {
    res = await fetchImpl(`${ENDPOINT}?${new URLSearchParams({ ...params, api_key: key })}`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    return { kind: "error" }; // network failure or timeout
  }
  const error = typeof body.error === "string" ? body.error : "";
  if (res.status === 429 || /run out of searches|out of searches|searches per month|plan.*limit|upgrade/i.test(error)) return { kind: "exhausted" };
  if (/hasn't returned any results|no results/i.test(error)) return { kind: "empty" };
  if (!res.ok || error) return { kind: "error" };
  return { kind: "ok", body };
}

const inflight = ((globalThis as unknown as { __serpInflight?: Map<string, Promise<unknown>> }).__serpInflight ??= new Map());

export interface SearchDeps {
  fetchImpl?: FetchLike;
  now?: number;
}

/**
 * Cached, de-duplicated, budgeted SerpApi search. `parse` turns the raw body
 * (or {} when Google found nothing) into the value that is cached and returned.
 */
export async function cachedSearch<T>(
  cacheKey: string,
  ttlSeconds: number,
  params: Record<string, string>,
  parse: (body: Record<string, unknown>, searchedAt: string) => T,
  deps: SearchDeps = {},
): Promise<{ ok: true; value: T; cached: boolean } | ({ ok: false } & SerpFailure)> {
  const now = deps.now ?? Date.now();
  const hit = await kvGet<T>(cacheKey, now);
  if (hit) return { ok: true, value: hit, cached: true };

  const pending = inflight.get(cacheKey) as Promise<Awaited<ReturnType<typeof cachedSearch<T>>>> | undefined;
  if (pending) return pending;

  const run = (async () => {
    if (!serpApiConfigured()) return { ok: false as const, status: "unavailable" as const, message: MESSAGES.unavailable };
    if ((await takeSearch(now)) === "limit") return { ok: false as const, status: "limit" as const, message: MESSAGES.limit };
    const outcome = await callSerpApi(params, deps.fetchImpl ?? fetch);
    const searchedAt = new Date(now).toISOString();
    if (outcome.kind === "exhausted") {
      await kvSet(EXHAUSTED_KEY, true, EXHAUSTED_TTL_S, now);
      await alertOncePerMonth("exhausted", await searchesThisMonth(now), now);
      return { ok: false as const, status: "limit" as const, message: MESSAGES.limit };
    }
    if (outcome.kind === "error") return { ok: false as const, status: "unavailable" as const, message: MESSAGES.unavailable };
    const value = parse(outcome.kind === "ok" ? outcome.body : {}, searchedAt);
    await kvSet(cacheKey, value, outcome.kind === "ok" ? ttlSeconds : Math.min(ttlSeconds, EMPTY_TTL_S), now);
    return { ok: true as const, value, cached: false };
  })();
  inflight.set(cacheKey, run);
  try {
    return await run;
  } finally {
    inflight.delete(cacheKey);
  }
}

// Small helpers for parsing SerpApi bodies safely.
export const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
export const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
export const httpsUrl = (v: unknown): string | null => { const s = str(v); return s && /^https:\/\//.test(s) ? s : null; };
export const arr = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : []);
