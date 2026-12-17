/**
 * Places to visit around an Explorer destination from Google Maps (via
 * SerpApi). Fetched when the user opens Experiences; cached for a week.
 * Opening status is left out: it is only true at the moment of the search.
 */
import { arr, cachedSearch, httpsUrl, num, str, type SearchDeps, type SerpFailure } from "./client";

const TTL_S = 7 * 24 * 60 * 60;
const MAX_PLACES = 12;

export interface Sight {
  title: string;
  /** Google's category, e.g. "Waterfall". */
  description: string | null;
  rating: number | null;
  reviews: number | null;
  image: string | null;
  /** The place on Google Maps. */
  link: string | null;
  address: string | null;
}

export type SightsResult =
  | { status: "ok"; place: string; sights: Sight[]; fetchedAt: string }
  | SerpFailure;

export function parsePlaces(body: Record<string, unknown>): Sight[] {
  return arr(body.local_results).slice(0, MAX_PLACES).map((p) => {
    const title = str(p.title) ?? "Unnamed place";
    const placeId = str(p.place_id);
    return {
      title,
      description: str(p.type),
      rating: num(p.rating),
      reviews: num(p.reviews),
      image: httpsUrl(p.thumbnail),
      // Google Maps URLs (documented format): opens this exact place by its id.
      link: placeId && /^[A-Za-z0-9_-]+$/.test(placeId)
        ? `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: title, query_place_id: placeId })}`
        : null,
      address: str(p.address),
    };
  });
}

export async function searchPlaces(
  q: { place: string; state: string; coords: [number, number] | null },
  deps: SearchDeps = {},
): Promise<SightsResult> {
  const text = q.place === q.state ? `things to do in ${q.place}` : `things to do in ${q.place}, ${q.state}`;
  const params: Record<string, string> = { engine: "google_maps", type: "search", q: text, hl: "en", gl: "in" };
  if (q.coords) params.ll = `@${q.coords[0].toFixed(4)},${q.coords[1].toFixed(4)},12z`;
  const key = `serp:places:v1:${text.toLowerCase()}`;
  const res = await cachedSearch(key, TTL_S, params, (body, fetchedAt) => ({ sights: parsePlaces(body), fetchedAt }), deps);
  if (!res.ok) return { status: res.status, message: res.message };
  return { status: "ok", place: q.place, ...res.value };
}
