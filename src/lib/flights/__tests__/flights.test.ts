import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { __resetKv } from "../../intelligence/cache";
import { AIRPORTS, airportsForState } from "../airports";
import { getFlightFares, parseFare, placeMatches } from "../travelpayouts";

const NOW = new Date("2026-12-11T10:00:00Z");
const GAU = AIRPORTS.GAU!;
const fare = (over: Record<string, unknown> = {}) => ({
  origin_airport: "DEL", destination_airport: "GAU", price: 9135, airline: "6E", departure_at: "2027-01-06T15:25:00+05:30",
  transfers: 0, duration_to: 140, link: "/search/DEL0601GAU1?t=abc&search_date=07122026&expected_price=9135", ...over,
});

beforeEach(() => __resetKv());

test("a valid fare keeps its real values and the date it was found", () => {
  const f = parseFare(fare(), GAU, NOW)!;
  assert.equal(f.price, 9135);
  assert.equal(f.airline, "IndiGo");
  assert.equal(f.departureDate, "2027-01-06");
  assert.equal(f.departureTime, "15:25");
  assert.equal(f.stops, 0);
  assert.equal(f.durationMin, 140);
  assert.equal(f.foundOn, "2026-12-07");
  assert.ok(f.link.startsWith("https://www.aviasales.com/search/DEL0601GAU1"));
});

test("malformed, departed or mismatched fares are dropped, never repaired", () => {
  assert.equal(parseFare(fare({ price: 0 }), GAU, NOW), null);
  assert.equal(parseFare(fare({ price: "9000" }), GAU, NOW), null);
  assert.equal(parseFare(fare({ departure_at: "2026-12-01T10:00:00+05:30" }), GAU, NOW), null, "already departed");
  assert.equal(parseFare(fare({ link: "https://evil.example/x" }), GAU, NOW), null, "only Aviasales search paths");
  assert.equal(parseFare(fare({ destination_airport: "IXB" }), GAU, NOW), null);
  assert.equal(parseFare(fare({ transfers: undefined }), GAU, NOW), null);
  assert.equal(parseFare(fare({ link: "/search/X?search_date=31022026" }), GAU, NOW)!.foundOn, null, "invalid found date isn't shown");
  assert.equal(parseFare(fare({ link: "/search/X?search_date=01012027" }), GAU, NOW)!.foundOn, null, "future found date isn't shown");
  assert.equal(parseFare(fare({ airline: "ZZ" }), GAU, NOW)!.airline, "ZZ", "unknown airline codes are shown as-is");
});

test("every state has airports, and Sikkim includes Bagdogra", () => {
  for (const st of ["Assam", "Arunachal Pradesh", "Meghalaya", "Sikkim", "Nagaland", "Manipur", "Mizoram", "Tripura"] as const) {
    assert.ok(airportsForState(st).length > 0, st);
  }
  assert.ok(airportsForState("Sikkim").some((a) => a.code === "IXB"));
});

function mockFetch(routes: Record<string, unknown[] | "error">) {
  const calls: string[] = [];
  const impl = async (url: string, init?: RequestInit) => {
    calls.push(url);
    if (url.includes("autocomplete")) {
      const term = new URL(url).searchParams.get("term");
      const places: Record<string, unknown[]> = {
        Delhi: [{ code: "DEL", name: "New Delhi", country_code: "IN" }],
        Tawang: [{ code: "NHA", name: "Nha Trang", country_code: "VN" }],
      };
      return new Response(JSON.stringify(places[term ?? ""] ?? []));
    }
    assert.ok((init?.headers as Record<string, string>)["X-Access-Token"], "token sent as a header");
    assert.ok(!url.includes("token="), "token never in the URL");
    const dest = new URL(url).searchParams.get("destination")!;
    const r = routes[dest];
    if (r === "error") return new Response("{}", { status: 500 });
    return new Response(JSON.stringify({ success: true, data: r ?? [] }));
  };
  return { impl, calls };
}

test("fares: cheapest per airport, sorted by price; airports without fares are listed, not invented", async () => {
  const { impl } = mockFetch({
    SHL: [fare({ destination_airport: "SHL", price: 13150, transfers: 1, link: "/search/a?search_date=10122026" })],
    GAU: [fare()],
  });
  const r = await getFlightFares({ origin: "Delhi", state: "Meghalaya", now: NOW, fetchImpl: impl, token: "t" });
  assert.equal(r.status, "ok");
  if (r.status !== "ok") return;
  assert.deepEqual(r.origin, { code: "DEL", name: "New Delhi" });
  assert.deepEqual(r.fares.map((f) => [f.airport.code, f.price]), [["GAU", 9135], ["SHL", 13150]]);
  assert.equal(r.month, null);

  const { impl: impl2 } = mockFetch({ IMF: [] });
  const none = await getFlightFares({ origin: "Delhi", state: "Manipur", now: NOW, fetchImpl: impl2, token: "t" });
  assert.ok(none.status === "ok" && none.fares.length === 0 && none.noFares[0]!.code === "IMF");
});

test("fares: a trip date asks for that month; a past date falls back to upcoming dates", async () => {
  const { impl, calls } = mockFetch({ IXA: [fare({ destination_airport: "IXA" })] });
  const r = await getFlightFares({ origin: "Delhi", state: "Tripura", startDate: "2027-01-20", now: NOW, fetchImpl: impl, token: "t" });
  assert.ok(r.status === "ok" && r.month === "2027-01");
  assert.ok(calls.some((u) => u.includes("departure_at=2027-01")));
  const past = await getFlightFares({ origin: "Delhi", state: "Tripura", startDate: "2026-10-01", now: NOW, fetchImpl: impl, token: "t" });
  assert.ok(past.status === "ok" && past.month === null);
});

test("fares: unknown origins, a missing token and API outages give clear states", async () => {
  const { impl } = mockFetch({});
  const unknown = await getFlightFares({ origin: "Tawang", state: "Assam", now: NOW, fetchImpl: impl, token: "t" });
  assert.equal(unknown.status, "no_origin_airport");
  const siliguri = await getFlightFares({ origin: "Siliguri", state: "Manipur", now: NOW, fetchImpl: mockFetch({ IMF: [] }).impl, token: "t" });
  assert.ok(siliguri.status === "ok" && siliguri.origin.code === "IXB", "Siliguri uses Bagdogra");
  assert.equal((await getFlightFares({ origin: "Delhi", state: "Assam", now: NOW, fetchImpl: impl, token: "" })).status, "unavailable");
  const down = await getFlightFares({ origin: "Delhi", state: "Mizoram", now: NOW, fetchImpl: mockFetch({ AJL: "error" }).impl, token: "t" });
  assert.equal(down.status, "unavailable");
});

test("fares and city lookups are cached", async () => {
  const { impl, calls } = mockFetch({ AJL: [fare({ destination_airport: "AJL" })] });
  await getFlightFares({ origin: "Delhi", state: "Mizoram", now: NOW, fetchImpl: impl, token: "t" });
  const n = calls.length;
  await getFlightFares({ origin: "Delhi", state: "Mizoram", now: NOW, fetchImpl: impl, token: "t" });
  assert.equal(calls.length, n, "second lookup made no requests");
});

test("city matches must share the typed name; unrelated guesses are rejected", async () => {
  assert.ok(placeMatches("Delhi", "New Delhi"));
  assert.ok(placeMatches("kolkata", "Kolkata"));
  assert.ok(placeMatches("Beng", "Bengaluru") === true);
  assert.equal(placeMatches("Tawang", "Nha Trang"), false);
  assert.equal(placeMatches("Noida", "Hanoi"), false);
  assert.equal(placeMatches("Gurgaon", "Tel Aviv Yafo"), false);
  const { impl } = mockFetch({ IMF: [] });
  const r = await getFlightFares({ origin: "Bangalore", state: "Manipur", now: NOW, fetchImpl: impl, token: "t" });
  assert.ok(r.status === "ok" && r.origin.code === "BLR", "former names map to the right airport");
  const g = await getFlightFares({ origin: "Gurgaon", state: "Manipur", now: NOW, fetchImpl: impl, token: "t" });
  assert.ok(g.status === "ok" && g.origin.code === "DEL");
});
