/**
 * Trains between stations from the RailCore Developer API (ir.railcore.tech).
 * Server-only: the key is read from RAIL_CORE_API_KEY, sent in a request
 * header, and never logged or sent to the browser.
 *
 * Only reference data is kept: schedules, running days, classes and fares,
 * which RailCore's API terms allow caching for up to 30 days. Seat status in
 * the same response "can be days old", so it is dropped, never shown.
 *
 * Every uncached call costs one RailCore request, so calls are cached and
 * counted against a daily budget (RAIL_CORE_DAILY_BUDGET, default 15, which
 * keeps a Free account's 500 requests a month in reach).
 */
import { kvGet, kvSet, takeRateLimit } from "../intelligence/cache";
import { placeMatches } from "../flights/travelpayouts";
import type { NEState } from "../places/northeast";
import { stationsForState, type Station } from "./stations";

const API = "https://ir.railcore.tech/v1";
const TIMEOUT_MS = 10000;
const ROUTE_TTL_S = 7 * 24 * 60 * 60;
const NO_TRAINS_TTL_S = 24 * 60 * 60;
const STATION_TTL_S = 30 * 24 * 60 * 60;
const CACHE_VERSION = "trains-v2";
const DEFAULT_DAILY_BUDGET = 15;
const MAX_TRAINS_PER_STATION = 6;
/** How far ahead a trip date is used; later dates fall back to a sample date. */
const MAX_DAYS_AHEAD = 120;
const SAMPLE_DAYS_AHEAD = 14;
/** When no railhead has a train on the date asked for, dates up to this many days either side are tried, nearest first. */
const NEARBY_DAYS = 3;

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
type Day = (typeof DAYS)[number];

export interface ClassFare {
  classCode: string;
  /** Whole rupees, General quota. */
  fare: number;
}

export interface TrainOption {
  number: string;
  name: string;
  from: { code: string; name: string };
  to: { code: string; name: string };
  /** Scheduled local times, HH:mm. */
  departureTime: string;
  arrivalTime: string;
  durationMin: number;
  /** Days after departure that the train arrives (0 = same day). */
  arrivalDayOffset: number;
  runningDays: Day[];
  classes: string[];
  fares: ClassFare[];
}

export interface StationTrains {
  station: Station;
  trains: TrainOption[];
  /** Date these trains run (YYYY-MM-DD): the requested date, or the closest date that has direct trains. */
  date: string;
}

export type TrainsResult =
  | {
      status: "ok";
      origin: { code: string; name: string };
      /** Journey date asked for (YYYY-MM-DD). A station's trains can be for a nearby date: see StationTrains.date. */
      date: string;
      /** True when date is the trip's start date; false when a sample date was used. */
      isTripDate: boolean;
      stations: StationTrains[];
      /** Railheads with no direct train from this origin on that date (or, when nearby dates were searched, near it). */
      noTrains: Station[];
      /** Days either side of date that were searched when it had no trains; 0 when they weren't. */
      searchedDays: number;
    }
  | { status: "no_origin_station"; message: string }
  | { status: "unavailable"; message: string };

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

class RailCoreError extends Error {
  readonly httpStatus: number;
  readonly code: string;
  constructor(httpStatus: number, code: string) {
    super(`RailCore ${httpStatus} ${code}`);
    this.httpStatus = httpStatus;
    this.code = code;
  }
}
class BudgetSpent extends Error {}

const UNAVAILABLE = "Train timetables aren't available right now. Please try again later.";

/** "KSR BENGALURU" → "KSR Bengaluru", "NEW JALPAIGURI JN." → "New Jalpaiguri Jn": vowel-less abbreviations stay in capitals. */
export const titleCase = (s: string) =>
  s.split(/(\s+)/).map((w) => (/^[B-DF-HJ-NP-TV-Z]{2,4}$/.test(w) && w !== "JN"
    ? w
    : w.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (_m, p: string, c: string) => p + c.toUpperCase()))).join("").replace(/\bJn\./g, "Jn");

/** Today's date in India (YYYY-MM-DD), plus n days. */
export function istDate(now: Date, plusDays = 0): string {
  return new Date(now.getTime() + 5.5 * 3600_000 + plusDays * 86_400_000).toISOString().slice(0, 10);
}

/** The trip's start date when it is between today and MAX_DAYS_AHEAD; otherwise a sample date two weeks out. */
export function journeyDate(startDate: string | undefined, now: Date): { date: string; isTripDate: boolean } {
  if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) && !Number.isNaN(Date.parse(`${startDate}T00:00:00Z`))) {
    if (startDate >= istDate(now) && startDate <= istDate(now, MAX_DAYS_AHEAD)) return { date: startDate, isTripDate: true };
  }
  return { date: istDate(now, SAMPLE_DAYS_AHEAD), isTripDate: false };
}

const isTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

interface ApiTrain {
  train_number?: unknown; train_name?: unknown; extended_train_name?: unknown;
  from_station_code?: unknown; from_station_name?: unknown; to_station_code?: unknown; to_station_name?: unknown;
  departure_time?: unknown; arrival_time?: unknown; duration_minutes?: unknown;
  classes?: unknown; running_days?: unknown; availability_summary?: unknown;
}

/** Validates one train from the API; anything malformed is dropped, never repaired. */
export function parseTrain(raw: ApiTrain): TrainOption | null {
  const number = typeof raw.train_number === "string" && /^[0-9A-Z]{4,6}$/.test(raw.train_number) ? raw.train_number : null;
  const nameRaw = typeof raw.extended_train_name === "string" && raw.extended_train_name.trim()
    ? raw.extended_train_name.trim()
    : typeof raw.train_name === "string" ? titleCase(raw.train_name.trim()) : "";
  const code = (v: unknown) => (typeof v === "string" && /^[A-Z]{1,5}$/.test(v) ? v : null);
  const fromCode = code(raw.from_station_code);
  const toCode = code(raw.to_station_code);
  const dur = typeof raw.duration_minutes === "number" && Number.isInteger(raw.duration_minutes) && raw.duration_minutes > 0
    ? raw.duration_minutes : null;
  if (!number || !nameRaw || !fromCode || !toCode || !isTime(raw.departure_time) || !isTime(raw.arrival_time) || !dur) return null;
  // The arrival time must agree with departure + duration (to the minute, modulo a day); otherwise the row is inconsistent.
  const arrivesAt = minutes(raw.departure_time) + dur;
  if (arrivesAt % 1440 !== minutes(raw.arrival_time)) return null;

  const runningDays = Array.isArray(raw.running_days)
    ? DAYS.filter((d) => (raw.running_days as unknown[]).includes(d))
    : [];
  const classes = Array.isArray(raw.classes)
    ? (raw.classes as unknown[]).filter((c): c is string => typeof c === "string" && /^[0-9A-Z]{1,3}$/.test(c))
    : [];
  const fares: ClassFare[] = [];
  if (Array.isArray(raw.availability_summary)) {
    for (const a of raw.availability_summary as { class_code?: unknown; fare?: unknown }[]) {
      if (typeof a?.class_code === "string" && classes.includes(a.class_code) && typeof a.fare === "number"
        && Number.isFinite(a.fare) && a.fare > 0 && !fares.some((f) => f.classCode === a.class_code)) {
        fares.push({ classCode: a.class_code, fare: Math.round(a.fare) });
      }
    }
  }
  fares.sort((a, b) => a.fare - b.fare);
  const stationName = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? titleCase(v.trim()) : fallback);
  return {
    number,
    name: nameRaw,
    from: { code: fromCode, name: stationName(raw.from_station_name, fromCode) },
    to: { code: toCode, name: stationName(raw.to_station_name, toCode) },
    departureTime: raw.departure_time,
    arrivalTime: raw.arrival_time,
    durationMin: dur,
    arrivalDayOffset: Math.floor(arrivesAt / 1440),
    runningDays,
    classes,
    fares,
  };
}

async function railcore(key: string, path: string, params: Record<string, string>, fetchImpl: FetchLike): Promise<unknown> {
  // Only calls that reach RailCore count against the daily budget.
  const budget = Number(process.env.RAIL_CORE_DAILY_BUDGET) > 0 ? Number(process.env.RAIL_CORE_DAILY_BUDGET) : DEFAULT_DAILY_BUDGET;
  if (!(await takeRateLimit("railcore:upstream", budget, "day"))) throw new BudgetSpent();
  const res = await fetchImpl(`${API}${path}?${new URLSearchParams(params)}`, {
    headers: { "X-RailCore-Key": key, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  let body: { success?: unknown; data?: unknown; error?: { code?: unknown } } = {};
  try {
    body = await res.json();
  } catch {
    /* non-JSON body: handled below */
  }
  if (!res.ok || body.success !== true) {
    throw new RailCoreError(res.status, typeof body.error?.code === "string" ? body.error.code : "UNKNOWN");
  }
  return body.data;
}

/** Resolves a typed departure city to a station code with RailCore's station search (cached 30 days). */
export async function resolveOriginStation(input: string, key: string, fetchImpl: FetchLike = fetch): Promise<{ code: string; name: string } | null> {
  const q = input.split(",")[0]!.trim().slice(0, 60);
  if (q.length < 2) return null;
  const cacheKey = `${CACHE_VERSION}:station:${q.toLowerCase()}`;
  const cached = await kvGet<{ code: string; name: string } | { none: true }>(cacheKey);
  if (cached) return "none" in cached ? null : cached;
  const data = (await railcore(key, "/stations/search", { q, limit: "8" }, fetchImpl)) as { results?: unknown };
  type R = { station_code?: unknown; station_name?: unknown; display_name?: unknown; city?: unknown; aliases?: unknown; is_major?: unknown };
  const results = Array.isArray(data?.results) ? (data.results as R[]) : [];
  // Station search returns its closest guesses even for unrelated text, so only a result whose
  // city, name or alias matches what was typed is used; a major station is preferred.
  const matching = results.filter((r) => typeof r.station_code === "string" && /^[A-Z]{1,5}$/.test(r.station_code) && (
    [r.city, r.station_name, r.display_name].some((n) => typeof n === "string" && placeMatches(q, n))
    || (Array.isArray(r.aliases) && r.aliases.some((a) => typeof a === "string" && placeMatches(q, a)))
  ));
  const pick = matching.find((r) => r.is_major === true) ?? matching[0];
  const found = pick
    ? { code: pick.station_code as string, name: titleCase(String(pick.display_name || pick.station_name || pick.station_code)) }
    : null;
  await kvSet(cacheKey, found ?? { none: true }, STATION_TTL_S);
  return found;
}

/** Direct trains from one origin to one railhead on a date (cached; [] when there are none). */
async function trainsTo(key: string, originCode: string, station: Station, date: string, fetchImpl: FetchLike): Promise<TrainOption[]> {
  const cacheKey = `${CACHE_VERSION}:route:${originCode}:${station.code}:${date}`;
  const cached = await kvGet<{ trains: TrainOption[] }>(cacheKey);
  if (cached) return cached.trains;
  let trains: TrainOption[];
  try {
    const data = (await railcore(key, "/routes/trains", { from: originCode, to: station.code, date, quota: "GN", match: "city" }, fetchImpl)) as { trains?: unknown };
    trains = (Array.isArray(data?.trains) ? (data.trains as ApiTrain[]) : [])
      .map(parseTrain)
      .filter((t): t is TrainOption => t !== null)
      .sort((a, b) => a.durationMin - b.durationMin)
      .slice(0, MAX_TRAINS_PER_STATION);
  } catch (e) {
    if (e instanceof RailCoreError && e.httpStatus === 404 && e.code === "NO_TRAINS_FOUND") {
      await kvSet(cacheKey, { trains: [] }, NO_TRAINS_TTL_S);
      return [];
    }
    throw e;
  }
  await kvSet(cacheKey, { trains }, trains.length ? ROUTE_TTL_S : NO_TRAINS_TTL_S);
  return trains;
}

/** YYYY-MM-DD plus n days. */
export function addDays(ymd: string, n: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** Dates to try after `date`, nearest first and later before earlier: +1, -1, +2, -2, …; never before `earliest`. */
export function nearbyDates(date: string, earliest: string, days = NEARBY_DAYS): string[] {
  const out: string[] = [];
  for (let n = 1; n <= days; n++) {
    out.push(addDays(date, n));
    const before = addDays(date, -n);
    if (before >= earliest) out.push(before);
  }
  return out;
}

/**
 * The closest date to `date` with direct trains to a station, trying nearbyDates in order.
 * Stops at the first failure (such as the daily budget running out) and reports it.
 */
async function closestTrains(key: string, originCode: string, station: Station, date: string, earliest: string, fetchImpl: FetchLike, onError?: (d: string) => void): Promise<{ date: string; trains: TrainOption[] } | null> {
  for (const d of nearbyDates(date, earliest)) {
    try {
      const trains = await trainsTo(key, originCode, station, d, fetchImpl);
      if (trains.length) return { date: d, trains };
    } catch (e) {
      onError?.(trainErrorDetail(e));
      return null;
    }
  }
  return null;
}

/** Error class and HTTP status only, for logs; never a URL, header or key. */
export function trainErrorDetail(e: unknown): string {
  if (e instanceof RailCoreError) return `${e.httpStatus} ${e.code}`;
  if (e instanceof BudgetSpent) return "daily_budget";
  return e instanceof Error ? e.name : "unknown";
}

export async function getTrains(opts: {
  origin: string;
  state: NEState;
  startDate?: string;
  now?: Date;
  fetchImpl?: FetchLike;
  apiKey?: string;
  onError?: (detail: string) => void;
}): Promise<TrainsResult> {
  const now = opts.now ?? new Date();
  const fetchImpl = opts.fetchImpl ?? fetch;
  const key = opts.apiKey ?? process.env.RAIL_CORE_API_KEY?.trim();
  if (!key) return { status: "unavailable", message: "Train timetables aren't available right now." };

  let origin: { code: string; name: string } | null;
  try {
    origin = await resolveOriginStation(opts.origin, key, fetchImpl);
  } catch (e) {
    opts.onError?.(trainErrorDetail(e));
    return { status: "unavailable", message: UNAVAILABLE };
  }
  if (!origin) {
    return { status: "no_origin_station", message: `We couldn't match ${opts.origin.trim()} to a railway station, so we can't show trains from there.` };
  }

  const { date, isTripDate } = journeyDate(opts.startDate, now);
  const stations = stationsForState(opts.state).filter((s) => s.code !== origin!.code);
  const settled = await Promise.allSettled(stations.map((s) => trainsTo(key, origin!.code, s, date, fetchImpl)));
  const failed = settled.filter((s): s is PromiseRejectedResult => s.status === "rejected");
  if (failed.length) opts.onError?.(trainErrorDetail(failed[0]!.reason));
  if (settled.length > 0 && failed.length === settled.length) return { status: "unavailable", message: UNAVAILABLE };

  const withTrains: StationTrains[] = [];
  let noTrains: Station[] = [];
  settled.forEach((s, i) => {
    if (s.status !== "fulfilled") return;
    if (s.value.length) withTrains.push({ station: stations[i]!, trains: s.value, date });
    else noTrains.push(stations[i]!);
  });

  // Many long-distance trains run only on some weekdays. When no railhead has a train on the date
  // asked for, look for the closest date that has one; each date tried is a separate (cached) request.
  let searchedDays = 0;
  if (withTrains.length === 0 && noTrains.length > 0) {
    searchedDays = NEARBY_DAYS;
    const nearby = await Promise.all(noTrains.map((s) => closestTrains(key, origin!.code, s, date, istDate(now), fetchImpl, opts.onError)));
    const still: Station[] = [];
    nearby.forEach((n, i) => {
      if (n) withTrains.push({ station: noTrains[i]!, trains: n.trains, date: n.date });
      else still.push(noTrains[i]!);
    });
    noTrains = still;
  }
  return { status: "ok", origin, date, isTripDate, stations: withTrains, noTrains, searchedDays };
}
