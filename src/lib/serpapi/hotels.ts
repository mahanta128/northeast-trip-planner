/**
 * Hotels for an Explorer destination from Google Hotels (via SerpApi).
 * Searched only when the user asks; prices are the lowest Google listed when
 * the search ran, in INR, never live availability.
 */
import { arr, cachedSearch, httpsUrl, num, str, type SearchDeps, type SerpFailure } from "./client";
import { istDay } from "./flights";

const TTL_S = 24 * 60 * 60;
const MAX_HOTELS = 12;
const MAX_DAYS_AHEAD = 330;

export interface HotelOption {
  name: string;
  /** Hotel's own website, when Google lists one. */
  link: string | null;
  kind: "hotel" | "rental";
  hotelClass: string | null;
  rating: number | null;
  reviews: number | null;
  /** Whole rupees: lowest nightly rate and the total for the stay, when listed. */
  pricePerNight: number | null;
  totalPrice: number | null;
  amenities: string[];
  image: string | null;
}

export type HotelsResult =
  | {
      status: "ok";
      place: string;
      checkIn: string;
      checkOut: string;
      nights: number;
      adults: number;
      hotels: HotelOption[];
      /** ISO time the search ran (results may come from the cache). */
      fetchedAt: string;
      /** Google Hotels page for the same search, for checking live prices. */
      googleUrl: string;
    }
  | { status: "invalid"; message: string }
  | SerpFailure;

function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function validateHotelQuery(q: { checkIn: string; nights: number; adults: number }, now = Date.now()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(q.checkIn) || Number.isNaN(new Date(`${q.checkIn}T00:00:00Z`).getTime())) return "Choose a check-in date.";
  if (q.checkIn < istDay(now)) return "The check-in date has already passed.";
  if (q.checkIn > istDay(now, MAX_DAYS_AHEAD)) return "Hotels can be searched up to about 11 months ahead.";
  if (!Number.isInteger(q.nights) || q.nights < 1 || q.nights > 14) return "Choose between 1 and 14 nights.";
  if (!Number.isInteger(q.adults) || q.adults < 1 || q.adults > 6) return "Choose between 1 and 6 guests.";
  return null;
}

export function parseHotels(body: Record<string, unknown>): HotelOption[] {
  return arr(body.properties).slice(0, MAX_HOTELS).map((p) => {
    const rate = (p.rate_per_night ?? {}) as Record<string, unknown>;
    const total = (p.total_rate ?? {}) as Record<string, unknown>;
    return {
      name: str(p.name) ?? "Unnamed property",
      link: httpsUrl(p.link),
      kind: p.type === "vacation rental" ? "rental" : "hotel",
      hotelClass: str(p.hotel_class),
      rating: num(p.overall_rating),
      reviews: num(p.reviews),
      pricePerNight: num(rate.extracted_lowest),
      totalPrice: num(total.extracted_lowest),
      amenities: Array.isArray(p.amenities) ? (p.amenities as unknown[]).filter((a): a is string => typeof a === "string").slice(0, 6) : [],
      image: httpsUrl(arr(p.images)[0]?.thumbnail),
    };
  });
}

export async function searchHotels(
  q: { place: string; state: string; checkIn: string; nights: number; adults: number },
  deps: SearchDeps = {},
): Promise<HotelsResult> {
  const invalid = validateHotelQuery(q, deps.now ?? Date.now());
  if (invalid) return { status: "invalid", message: invalid };
  const checkOut = addDays(q.checkIn, q.nights);
  const text = q.place === q.state ? `Hotels in ${q.place}` : `Hotels in ${q.place}, ${q.state}`;
  const params = { engine: "google_hotels", q: text, check_in_date: q.checkIn, check_out_date: checkOut, adults: String(q.adults), currency: "INR", gl: "in", hl: "en" };
  const key = `serp:hotels:v2:${text.toLowerCase()}:${q.checkIn}:${q.nights}:${q.adults}`;
  const res = await cachedSearch(key, TTL_S, params, (body, fetchedAt) => ({ hotels: parseHotels(body), fetchedAt }), deps);
  if (!res.ok) return { status: res.status, message: res.message };
  return {
    status: "ok", place: q.place, checkIn: q.checkIn, checkOut, nights: q.nights, adults: q.adults, ...res.value,
    googleUrl: `https://www.google.com/travel/search?${new URLSearchParams({ q: text, hl: "en", gl: "in", curr: "INR" })}`,
  };
}
