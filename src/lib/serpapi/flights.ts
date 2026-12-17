/**
 * Flights for an Explorer journey from Google Flights (via SerpApi).
 *
 * The traveller's destination (e.g. Shillong) and the flight destination are
 * kept apart: we search the airports in or serving the destination state
 * (e.g. SHL and the Guwahati gateway, GAU) and say where each flight lands.
 * Nothing is estimated: prices are Google's, in INR, for all travellers
 * together, with the time the search ran. Onward travel isn't priced.
 */
import type { NEState } from "../places/northeast";
import { airportsForState, AIRPORTS, type Airport } from "../flights/airports";
import { resolveOriginAirport } from "../flights/origins";
import { arr, cachedSearch, httpsUrl, num, str, type SearchDeps, type SerpFailure } from "./client";

const TTL_S = 2 * 60 * 60;
const MAX_DAYS_AHEAD = 330;
const MAX_OPTIONS = 15;

export const CABINS = { economy: "1", premium_economy: "2", business: "3", first: "4" } as const;
export type Cabin = keyof typeof CABINS;
export type TripType = "one_way" | "round_trip";

export interface FlightQuery {
  origin: string;
  /** The traveller's final destination and its state. */
  place: string;
  state: NEState;
  tripType: TripType;
  departDate: string;
  returnDate?: string;
  adults: number;
  cabin: Cabin;
}

export interface FlightLeg {
  airline: string;
  flightNumber: string;
  aircraft: string | null;
  from: { code: string; name: string; time: string };
  to: { code: string; name: string; time: string };
  durationMin: number | null;
  /** Google's notes on this flight, e.g. "Often delayed by 30+ min". */
  notes: string[];
}

export interface FlightOption {
  legs: FlightLeg[];
  layovers: { code: string; name: string; durationMin: number | null; overnight: boolean }[];
  totalMin: number | null;
  stops: number;
  /** Whole rupees for all travellers together (round trips: both directions); null when Google shows no price. */
  price: number | null;
  /** Google's "best" pick for this search. */
  best: boolean;
  /** Round trips only: fetch return flights for this outbound option. */
  departureToken: string | null;
}

export type FlightsResult =
  | {
      status: "ok";
      tripType: TripType;
      origin: { codes: string; name: string };
      /** Airports searched for the destination, with where they are. */
      airports: Airport[];
      place: string;
      departDate: string;
      returnDate: string | null;
      adults: number;
      cabin: Cabin;
      options: FlightOption[];
      priceInsights: { lowest: number | null; level: string | null; typicalRange: [number, number] | null } | null;
      /** ISO time the search ran (results may come from the cache). */
      searchedAt: string;
      /** The same search on Google Flights, as SerpApi returned it. */
      googleFlightsUrl: string | null;
    }
  | { status: "invalid"; message: string }
  | { status: "no_origin_airport"; message: string }
  | { status: "no_airports"; message: string }
  | SerpFailure;

export type ReturnFlightsResult =
  | { status: "ok"; options: FlightOption[]; searchedAt: string }
  | { status: "invalid"; message: string }
  | SerpFailure;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TOKEN = /^[A-Za-z0-9_\-+/=]{20,4000}$/;

/** Today in India (YYYY-MM-DD), plus `days`. */
export function istDay(now: number, days = 0): string {
  return new Date(now + 5.5 * 60 * 60 * 1000 + days * 86_400_000).toISOString().slice(0, 10);
}

function validDate(d: string): boolean {
  if (!DATE.test(d)) return false;
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
}

/** Checks the inputs a user must give before any search runs. */
export function validateFlightQuery(q: FlightQuery, now = Date.now()): string | null {
  const today = istDay(now), last = istDay(now, MAX_DAYS_AHEAD);
  if (!validDate(q.departDate)) return "Choose a departure date.";
  if (q.departDate < today) return "The departure date has already passed.";
  if (q.departDate > last) return "Flights can be searched up to about 11 months ahead.";
  if (q.tripType === "round_trip") {
    if (!q.returnDate || !validDate(q.returnDate)) return "Choose a return date.";
    if (q.returnDate < q.departDate) return "The return date must be on or after the departure date.";
    if (q.returnDate > last) return "Flights can be searched up to about 11 months ahead.";
  }
  if (!Number.isInteger(q.adults) || q.adults < 1 || q.adults > 9) return "Choose between 1 and 9 travellers.";
  if (!(q.cabin in CABINS)) return "Choose a cabin class.";
  return null;
}

function parseOption(o: Record<string, unknown>, best: boolean): FlightOption | null {
  const legs: FlightLeg[] = arr(o.flights).map((f) => {
    const dep = (f.departure_airport ?? {}) as Record<string, unknown>;
    const arrA = (f.arrival_airport ?? {}) as Record<string, unknown>;
    const notes = [
      ...(f.often_delayed_by_over_30_min === true ? ["Often delayed by 30+ min"] : []),
      ...(f.overnight === true ? ["Overnight"] : []),
    ];
    return {
      airline: str(f.airline) ?? "Airline not listed",
      flightNumber: str(f.flight_number) ?? "",
      aircraft: str(f.airplane),
      from: { code: str(dep.id) ?? "", name: str(dep.name) ?? "", time: str(dep.time) ?? "" },
      to: { code: str(arrA.id) ?? "", name: str(arrA.name) ?? "", time: str(arrA.time) ?? "" },
      durationMin: num(f.duration),
      notes,
    };
  });
  if (legs.length === 0 || legs.some((l) => !l.from.code || !l.to.code || !l.from.time || !l.to.time)) return null;
  return {
    legs,
    layovers: arr(o.layovers).map((l) => ({ code: str(l.id) ?? "", name: str(l.name) ?? "", durationMin: num(l.duration), overnight: l.overnight === true })),
    totalMin: num(o.total_duration),
    stops: legs.length - 1,
    price: num(o.price),
    best,
    departureToken: str(o.departure_token),
  };
}

function parseOptions(body: Record<string, unknown>): FlightOption[] {
  return [
    ...arr(body.best_flights).map((o) => parseOption(o, true)),
    ...arr(body.other_flights).map((o) => parseOption(o, false)),
  ].filter((o): o is FlightOption => o !== null).slice(0, MAX_OPTIONS);
}

function googleUrl(body: Record<string, unknown>): string | null {
  const u = httpsUrl((body.search_metadata as Record<string, unknown> | undefined)?.google_flights_url);
  return u && u.startsWith("https://www.google.com/travel/flights") ? u : null;
}

function baseParams(q: FlightQuery, dep: string, arrIds: string): Record<string, string> {
  const p: Record<string, string> = {
    engine: "google_flights", departure_id: dep, arrival_id: arrIds, type: q.tripType === "round_trip" ? "1" : "2",
    outbound_date: q.departDate, adults: String(q.adults), travel_class: CABINS[q.cabin], currency: "INR", gl: "in", hl: "en",
  };
  if (q.tripType === "round_trip" && q.returnDate) p.return_date = q.returnDate;
  return p;
}

/** Where to fly from and to; null with a message when there's nothing to search. */
function route(q: FlightQuery): { dep: string; originName: string; airports: Airport[] } | { status: "no_origin_airport" | "no_airports"; message: string } {
  const origin = resolveOriginAirport(q.origin);
  if (!origin) return { status: "no_origin_airport", message: `We couldn't match ${q.origin.trim()} to an airport, so we can't search flights from there.` };
  const originCodes = new Set(origin.codes.split(","));
  const airports = airportsForState(q.state).filter((a) => !originCodes.has(a.code) && AIRPORTS[a.code]);
  if (airports.length === 0) return { status: "no_airports", message: `${origin.name} already has the airport for ${q.place}, so there's no flight to search.` };
  return { dep: origin.codes, originName: origin.name, airports };
}

export async function searchFlights(q: FlightQuery, deps: SearchDeps = {}): Promise<FlightsResult> {
  const now = deps.now ?? Date.now();
  const invalid = validateFlightQuery(q, now);
  if (invalid) return { status: "invalid", message: invalid };
  const r = route(q);
  if ("status" in r) return r;
  const arrIds = r.airports.map((a) => a.code).join(",");
  const params = baseParams(q, r.dep, arrIds);
  const key = `serp:flights:v1:${r.dep}:${arrIds}:${params.type}:${q.departDate}:${params.return_date ?? "-"}:${q.adults}:${q.cabin}`;

  const res = await cachedSearch(key, TTL_S, params, (body, searchedAt) => {
    const pi = body.price_insights as Record<string, unknown> | undefined;
    const range = Array.isArray(pi?.typical_price_range) && pi!.typical_price_range.length === 2 ? (pi!.typical_price_range as unknown[]).map(num) : null;
    return {
      options: parseOptions(body),
      priceInsights: pi ? { lowest: num(pi.lowest_price), level: str(pi.price_level), typicalRange: range && range[0] != null && range[1] != null ? [range[0], range[1]] as [number, number] : null } : null,
      searchedAt,
      googleFlightsUrl: googleUrl(body),
    };
  }, deps);
  if (!res.ok) return { status: res.status, message: res.message };
  return {
    status: "ok", tripType: q.tripType, origin: { codes: r.dep, name: r.originName }, airports: r.airports, place: q.place,
    departDate: q.departDate, returnDate: q.tripType === "round_trip" ? q.returnDate ?? null : null, adults: q.adults, cabin: q.cabin,
    ...res.value,
  };
}

/** Return flights for one round-trip outbound option. Spends a search, so only on request. */
export async function searchReturnFlights(q: FlightQuery, departureToken: string, deps: SearchDeps = {}): Promise<ReturnFlightsResult> {
  const now = deps.now ?? Date.now();
  if (q.tripType !== "round_trip") return { status: "invalid", message: "Return flights are only for round trips." };
  const invalid = validateFlightQuery(q, now);
  if (invalid) return { status: "invalid", message: invalid };
  if (!TOKEN.test(departureToken)) return { status: "invalid", message: "That flight can't be looked up. Please search again." };
  const r = route(q);
  if ("status" in r) return { status: "invalid", message: r.message };
  const arrIds = r.airports.map((a) => a.code).join(",");
  const params = { ...baseParams(q, r.dep, arrIds), departure_token: departureToken };
  const { createHash } = await import("node:crypto");
  const key = `serp:flights-return:v1:${createHash("sha256").update(JSON.stringify(params)).digest("hex").slice(0, 32)}`;
  const res = await cachedSearch(key, TTL_S, params, (body, searchedAt) => ({ options: parseOptions(body), searchedAt }), deps);
  if (!res.ok) return { status: res.status, message: res.message };
  return { status: "ok", ...res.value };
}
