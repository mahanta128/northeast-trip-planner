/**
 * Direct trains for an Explorer journey (RailCore Developer API).
 *
 * GET ?from=…&to=…[&start=YYYY-MM-DD] → TrainsResult JSON.
 *
 * Limited per visitor (hashed IP), and every uncached lookup also counts
 * against a daily RailCore budget (see src/lib/trains/railcore.ts).
 */
import { validateJourney } from "@/lib/explorer/journey";
import { takeRateLimit } from "@/lib/intelligence/cache";
import { getTrains } from "@/lib/trains/railcore";
import { visitorKey } from "@/lib/http/visitor";

const PER_VISITOR_PER_HOUR = 30;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const url = new URL(req.url);
  const journey = validateJourney(url.searchParams.get("from") ?? "", url.searchParams.get("to") ?? "");
  if (!journey.ok) return json({ status: "invalid", message: journey.error }, 400);
  if (!(await takeRateLimit(visitorKey(req, "trains"), PER_VISITOR_PER_HOUR, "hour"))) {
    return json({ status: "unavailable", message: "Too many requests right now. Please try again later." }, 429);
  }
  const started = Date.now();
  let detail: string | undefined;
  const result = await getTrains({
    origin: journey.origin,
    state: journey.destination.state,
    startDate: url.searchParams.get("start") ?? undefined,
    onError: (d) => { detail = d; },
  });
  const log = {
    event: "trains", state: journey.destination.state, status: result.status,
    origin: result.status === "ok" ? result.origin.code : null,
    trains: result.status === "ok" ? result.stations.reduce((n, s) => n + s.trains.length, 0) : 0,
    ms: Date.now() - started, ...(detail ? { detail } : {}),
  };
  if (detail) console.warn(`[trains] ${JSON.stringify(log)}`);
  else console.info(`[trains] ${JSON.stringify(log)}`);
  return json(result);
}
