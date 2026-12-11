/**
 * Flight fares for an Explorer journey (Travelpayouts / Aviasales Data API).
 *
 * GET ?from=…&to=…[&start=YYYY-MM-DD] → FlightFaresResult JSON.
 *
 * Read-only and free to call, but limited per visitor (hashed IP) because each
 * uncached lookup calls Travelpayouts. Fares and city lookups are cached in
 * Redis when configured.
 */
import { validateJourney } from "@/lib/explorer/journey";
import { takeRateLimit } from "@/lib/intelligence/cache";
import { getFlightFares } from "@/lib/flights/travelpayouts";
import { visitorKey } from "@/lib/http/visitor";

const PER_VISITOR_PER_HOUR = 60;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const url = new URL(req.url);
  const journey = validateJourney(url.searchParams.get("from") ?? "", url.searchParams.get("to") ?? "");
  if (!journey.ok) return json({ status: "invalid", message: journey.error }, 400);
  if (!(await takeRateLimit(visitorKey(req, "flights"), PER_VISITOR_PER_HOUR, "hour"))) {
    return json({ status: "unavailable", message: "Too many requests right now. Please try again later." }, 429);
  }
  const started = Date.now();
  const result = await getFlightFares({
    origin: journey.origin,
    state: journey.destination.state,
    startDate: url.searchParams.get("start") ?? undefined,
  });
  console.info(`[flights] ${JSON.stringify({
    event: "flight_fares", state: journey.destination.state, status: result.status,
    origin: result.status === "ok" ? result.origin.code : null,
    fares: result.status === "ok" ? result.fares.length : 0, ms: Date.now() - started,
  })}`);
  return json(result);
}
