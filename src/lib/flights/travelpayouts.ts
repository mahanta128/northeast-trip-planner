/**
 * Flight fares from the Travelpayouts (Aviasales) Data API. Server-only: the
 * token is read from TRAVELPAYOUTS_API_TOKEN and never sent to the browser.
 *
 * The API returns the cheapest fares Aviasales users found in recent searches
 * (a cache), not live availability. Every fare shown keeps the date it was
 * found, and nothing is filled in when a route has no recent fares.
 */
import { kvGet, kvSet } from "../intelligence/cache";
import type { NEState } from "../places/northeast";
import { AIRPORTS, airportsForState, type Airport } from "./airports";

const API = "https://api.travelpayouts.com/aviasales/v3/prices_for_dates";
const PLACES = "https://autocomplete.travelpayouts.com/places2";
const BOOKING_BASE = "https://www.aviasales.com";
const TIMEOUT_MS = 8000;
const FARE_TTL_S = 6 * 60 * 60; // fares are a cache of recent searches; re-check a few times a day
const PLACE_TTL_S = 30 * 24 * 60 * 60;
const CACHE_VERSION = "flights-v2";

/** Airline names for codes that fly in India; other codes are shown as-is. */
const AIRLINES: Record<string, string> = {
  "6E": "IndiGo", AI: "Air India", IX: "Air India Express", QP: "Akasa Air", SG: "SpiceJet",
  "9I": "Alliance Air", S5: "Star Air", UK: "Vistara", I5: "AIX Connect",
};

/**
 * Typed names the place search doesn't match by name: former city names, and
 * places without an airport mapped to the airport city that serves them.
 */
const ORIGIN_AIRPORT_ALIASES: Record<string, { code: string; name: string }> = {
  siliguri: { code: "IXB", name: "Bagdogra (for Siliguri)" },
  bagdogra: { code: "IXB", name: "Bagdogra" },
  bangalore: { code: "BLR", name: "Bengaluru" },
  bombay: { code: "BOM", name: "Mumbai" },
  calcutta: { code: "CCU", name: "Kolkata" },
  madras: { code: "MAA", name: "Chennai" },
  poona: { code: "PNQ", name: "Pune" },
  trivandrum: { code: "TRV", name: "Thiruvananthapuram" },
  cochin: { code: "COK", name: "Kochi" },
  baroda: { code: "BDQ", name: "Vadodara" },
  gurgaon: { code: "DEL", name: "New Delhi (for Gurgaon)" },
  gurugram: { code: "DEL", name: "New Delhi (for Gurugram)" },
  noida: { code: "DEL", name: "New Delhi (for Noida)" },
  ghaziabad: { code: "DEL", name: "New Delhi (for Ghaziabad)" },
  faridabad: { code: "DEL", name: "New Delhi (for Faridabad)" },
  "navi mumbai": { code: "BOM", name: "Mumbai (for Navi Mumbai)" },
  thane: { code: "BOM", name: "Mumbai (for Thane)" },
  howrah: { code: "CCU", name: "Kolkata (for Howrah)" },
  secunderabad: { code: "HYD", name: "Hyderabad (for Secunderabad)" },
};

const normName = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * The place search returns its closest guess even for unrelated input (e.g.
 * "Tawang" → Nha Trang), so a result is used only when its name matches what
 * was typed: the same name, one of its words ("Delhi" → New Delhi), or a name
 * starting with the typed text.
 */
export function placeMatches(typed: string, name: string): boolean {
  const q = normName(typed);
  const n = normName(name);
  if (!q || !n) return false;
  return n === q || n.split(" ").includes(q) || (q.length >= 4 && n.startsWith(q));
}

export interface FareOption {
  airport: Airport;
  /** Whole rupees. */
  price: number;
  /** Local departure date and time as given by the API, e.g. "2027-01-06" and "15:25". */
  departureDate: string;
  departureTime: string;
  airline: string;
  stops: number;
  durationMin: number | null;
  /** Aviasales search link for this fare. */
  link: string;
  /** Date Aviasales users found this fare (YYYY-MM-DD), when the API says. */
  foundOn: string | null;
}

export type FlightFaresResult =
  | {
      status: "ok";
      origin: { code: string; name: string };
      /** YYYY-MM when fares are for the trip's month; null for the cheapest upcoming dates. */
      month: string | null;
      fares: FareOption[];
      /** Airports checked that had no recent fares from this origin. */
      noFares: Airport[];
    }
  | { status: "no_origin_airport"; message: string }
  | { status: "unavailable"; message: string };

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

interface ApiFare {
  origin_airport?: unknown; destination_airport?: unknown; price?: unknown; airline?: unknown;
  departure_at?: unknown; transfers?: unknown; duration_to?: unknown; duration?: unknown; link?: unknown;
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** Validates one API fare; anything malformed or already departed is dropped, never repaired. */
export function parseFare(raw: ApiFare, airport: Airport, now: Date): FareOption | null {
  const price = typeof raw.price === "number" && Number.isFinite(raw.price) && raw.price > 0 ? Math.round(raw.price) : null;
  const dep = typeof raw.departure_at === "string" ? raw.departure_at : "";
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(dep);
  const link = typeof raw.link === "string" && raw.link.startsWith("/search/") ? raw.link : null;
  if (!price || !m || !link) return null;
  if (typeof raw.destination_airport === "string" && raw.destination_airport !== airport.code) return null;
  const departs = new Date(dep);
  if (Number.isNaN(departs.getTime()) || departs.getTime() <= now.getTime()) return null;
  const stops = typeof raw.transfers === "number" && raw.transfers >= 0 ? raw.transfers : null;
  if (stops === null) return null;
  const durationRaw = typeof raw.duration_to === "number" ? raw.duration_to : typeof raw.duration === "number" ? raw.duration : null;
  const airlineCode = typeof raw.airline === "string" ? raw.airline.slice(0, 3) : "";
  // search_date (DDMMYYYY) in the link is when the fare was found; kept only if it is a real, non-future date.
  const sd = /[?&]search_date=(\d{2})(\d{2})(\d{4})(?:&|$)/.exec(link);
  let foundOn: string | null = null;
  if (sd) {
    const d = new Date(`${sd[3]}-${sd[2]}-${sd[1]}T00:00:00Z`);
    if (!Number.isNaN(d.getTime()) && isoDay(d) === `${sd[3]}-${sd[2]}-${sd[1]}` && d.getTime() <= now.getTime()) foundOn = isoDay(d);
  }
  return {
    airport,
    price,
    departureDate: m[1]!,
    departureTime: m[2]!,
    airline: AIRLINES[airlineCode] ?? airlineCode,
    stops,
    durationMin: durationRaw && durationRaw > 0 ? Math.round(durationRaw) : null,
    link: `${BOOKING_BASE}${link}`,
    foundOn,
  };
}

async function getJson(fetchImpl: FetchLike, url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Resolves a typed departure city to an IATA city code via Travelpayouts' place search. */
export async function resolveOrigin(input: string, fetchImpl: FetchLike = fetch): Promise<{ code: string; name: string } | null> {
  const q = input.split(",")[0]!.trim().slice(0, 60);
  if (!q) return null;
  const alias = ORIGIN_AIRPORT_ALIASES[normName(q)];
  if (alias) return alias;
  const key = `${CACHE_VERSION}:place:${q.toLowerCase()}`;
  const cached = await kvGet<{ code: string; name: string } | { none: true }>(key);
  if (cached) return "none" in cached ? null : cached;
  const params = new URLSearchParams({ term: q, locale: "en" });
  params.append("types[]", "city");
  const data = await getJson(fetchImpl, `${PLACES}?${params}`);
  const list = Array.isArray(data) ? (data as { code?: unknown; name?: unknown }[]) : [];
  const match = list.find((p) => typeof p.code === "string" && /^[A-Z]{3}$/.test(p.code) && typeof p.name === "string" && placeMatches(q, p.name));
  const found = match ? { code: match.code as string, name: match.name as string } : null;
  await kvSet(key, found ?? { none: true }, PLACE_TTL_S);
  return found;
}

/** Cheapest recent one-way fare from an origin city to one airport (null when none). */
async function cheapestFare(token: string, originCode: string, airport: Airport, month: string | null, now: Date, fetchImpl: FetchLike): Promise<FareOption | null> {
  const key = `${CACHE_VERSION}:fare:${originCode}:${airport.code}:${month ?? "any"}`;
  const cached = await kvGet<{ fare: FareOption | null }>(key);
  if (cached) return cached.fare && new Date(`${cached.fare.departureDate}T23:59:59+05:30`) > now ? cached.fare : null;
  const params = new URLSearchParams({
    origin: originCode, destination: airport.code, one_way: "true", currency: "inr", sorting: "price", limit: "5",
  });
  if (month) params.set("departure_at", month);
  const body = (await getJson(fetchImpl, `${API}?${params}`, { "X-Access-Token": token })) as { success?: unknown; data?: unknown };
  if (body.success !== true || !Array.isArray(body.data)) throw new Error("bad response");
  const fare = (body.data as ApiFare[]).map((f) => parseFare(f, airport, now)).find((f): f is FareOption => f !== null) ?? null;
  await kvSet(key, { fare }, FARE_TTL_S);
  return fare;
}

export async function getFlightFares(opts: {
  origin: string;
  state: NEState;
  /** Trip start date (YYYY-MM-DD); fares are then looked up for that month. */
  startDate?: string;
  now?: Date;
  fetchImpl?: FetchLike;
  token?: string;
}): Promise<FlightFaresResult> {
  const now = opts.now ?? new Date();
  const fetchImpl = opts.fetchImpl ?? fetch;
  const token = opts.token ?? process.env.TRAVELPAYOUTS_API_TOKEN?.trim();
  if (!token) return { status: "unavailable", message: "Flight fares aren't available right now." };

  let origin: { code: string; name: string } | null;
  try {
    origin = await resolveOrigin(opts.origin, fetchImpl);
  } catch {
    return { status: "unavailable", message: "Flight fares aren't available right now. Please try again later." };
  }
  if (!origin) {
    return { status: "no_origin_airport", message: `We couldn't match ${opts.origin.trim()} to an airport, so we can't show flight fares from there.` };
  }

  // Only months that haven't ended; a past trip date falls back to the cheapest upcoming dates.
  const month = opts.startDate && /^\d{4}-\d{2}-\d{2}$/.test(opts.startDate) && opts.startDate.slice(0, 7) >= isoDay(now).slice(0, 7)
    ? opts.startDate.slice(0, 7)
    : null;
  const airports = airportsForState(opts.state).filter((a) => a.code !== origin!.code && AIRPORTS[a.code]);
  const settled = await Promise.allSettled(airports.map((a) => cheapestFare(token, origin!.code, a, month, now, fetchImpl)));
  if (settled.length > 0 && settled.every((s) => s.status === "rejected")) {
    return { status: "unavailable", message: "Flight fares aren't available right now. Please try again later." };
  }
  const fares: FareOption[] = [];
  const noFares: Airport[] = [];
  settled.forEach((s, i) => {
    if (s.status === "fulfilled" && s.value) fares.push(s.value);
    else if (s.status === "fulfilled") noFares.push(airports[i]!);
  });
  fares.sort((a, b) => a.price - b.price);
  return { status: "ok", origin, month, fares, noFares };
}
