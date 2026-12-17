/**
 * Places to visit for an Explorer destination (Google Maps via SerpApi).
 *
 * GET ?from=…&to=… → SightsResult JSON.
 *
 * Fetched when the user opens Experiences; cached for a week per destination.
 * Uncached searches are limited per visitor and by the site-wide SerpApi limits.
 */
import { validateJourney } from "@/lib/explorer/journey";
import { takeRateLimit } from "@/lib/intelligence/cache";
import { visitorKey } from "@/lib/http/visitor";
import { resolveCoordsExact } from "@/app/lib/geo";
import { searchPlaces } from "@/lib/serpapi/places";

const PER_VISITOR_PER_HOUR = 30;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const journey = validateJourney(p.get("from") ?? "", p.get("to") ?? "");
  if (!journey.ok) return json({ status: "invalid", message: journey.error }, 400);
  if (!(await takeRateLimit(visitorKey(req, "sights"), PER_VISITOR_PER_HOUR, "hour"))) {
    return json({ status: "limit", message: "Too many requests right now. Please try again later." }, 429);
  }
  const started = Date.now();
  const result = await searchPlaces({
    place: journey.destination.name,
    state: journey.destination.state,
    coords: resolveCoordsExact(journey.destination.name),
  });
  console.info(`[sights] ${JSON.stringify({ event: "sights", place: journey.destination.name, status: result.status, sights: result.status === "ok" ? result.sights.length : 0, ms: Date.now() - started })}`);
  return json(result);
}
