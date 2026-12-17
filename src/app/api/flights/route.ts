/**
 * Flights for an Explorer journey (Google Flights via SerpApi).
 *
 * GET ?from=…&to=…&trip=one_way|round_trip&depart=YYYY-MM-DD[&return=YYYY-MM-DD]&adults=N&cabin=economy|premium_economy|business|first
 *   → FlightsResult JSON
 * Add &departure_token=… (round trips) → ReturnFlightsResult JSON, return flights for one outbound option.
 *
 * Runs only when the user searches. Cached searches spend nothing; others are
 * limited per visitor and by the site-wide daily and monthly SerpApi limits.
 */
import { validateJourney } from "@/lib/explorer/journey";
import { takeRateLimit } from "@/lib/intelligence/cache";
import { visitorKey } from "@/lib/http/visitor";
import { CABINS, searchFlights, searchReturnFlights, type Cabin, type FlightQuery } from "@/lib/serpapi/flights";

const PER_VISITOR_PER_HOUR = 20;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const url = new URL(req.url);
  const p = url.searchParams;
  const journey = validateJourney(p.get("from") ?? "", p.get("to") ?? "");
  if (!journey.ok) return json({ status: "invalid", message: journey.error }, 400);

  const cabin = (p.get("cabin") ?? "economy") as Cabin;
  const query: FlightQuery = {
    origin: journey.origin,
    place: journey.destination.name,
    state: journey.destination.state,
    tripType: p.get("trip") === "round_trip" ? "round_trip" : "one_way",
    departDate: p.get("depart") ?? "",
    returnDate: p.get("return") ?? undefined,
    adults: Number(p.get("adults") ?? "1"),
    cabin: cabin in CABINS ? cabin : ("invalid" as Cabin),
  };

  if (!(await takeRateLimit(visitorKey(req, "flights"), PER_VISITOR_PER_HOUR, "hour"))) {
    return json({ status: "limit", message: "Too many searches right now. Please try again later." }, 429);
  }

  const started = Date.now();
  const token = p.get("departure_token");
  const result = token ? await searchReturnFlights(query, token) : await searchFlights(query);
  console.info(`[flights] ${JSON.stringify({
    event: token ? "return_flights" : "flights", state: journey.destination.state, trip: query.tripType, status: result.status,
    options: result.status === "ok" ? result.options.length : 0, ms: Date.now() - started,
  })}`);
  return json(result, result.status === "invalid" ? 400 : 200);
}
