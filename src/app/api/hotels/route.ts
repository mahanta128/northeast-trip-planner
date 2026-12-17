/**
 * Hotels for an Explorer destination (Google Hotels via SerpApi).
 *
 * GET ?from=…&to=…&checkin=YYYY-MM-DD&nights=N&adults=N → HotelsResult JSON.
 *
 * Runs only when the user searches in Hotels. Cached searches spend nothing;
 * others are limited per visitor and by the site-wide SerpApi limits.
 */
import { validateJourney } from "@/lib/explorer/journey";
import { takeRateLimit } from "@/lib/intelligence/cache";
import { visitorKey } from "@/lib/http/visitor";
import { searchHotels } from "@/lib/serpapi/hotels";

const PER_VISITOR_PER_HOUR = 20;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const journey = validateJourney(p.get("from") ?? "", p.get("to") ?? "");
  if (!journey.ok) return json({ status: "invalid", message: journey.error }, 400);
  if (!(await takeRateLimit(visitorKey(req, "hotels"), PER_VISITOR_PER_HOUR, "hour"))) {
    return json({ status: "limit", message: "Too many searches right now. Please try again later." }, 429);
  }
  const started = Date.now();
  const result = await searchHotels({
    place: journey.destination.name,
    state: journey.destination.state,
    checkIn: p.get("checkin") ?? "",
    nights: Number(p.get("nights") ?? "2"),
    adults: Number(p.get("adults") ?? "2"),
  });
  console.info(`[hotels] ${JSON.stringify({ event: "hotels", place: journey.destination.name, status: result.status, hotels: result.status === "ok" ? result.hotels.length : 0, ms: Date.now() - started })}`);
  return json(result, result.status === "invalid" ? 400 : 200);
}
