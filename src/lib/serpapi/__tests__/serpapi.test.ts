import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { __resetKv, __resetResearchStore } from "../../intelligence/cache";
import { searchFlights, searchReturnFlights, validateFlightQuery, type FlightQuery } from "../flights";
import { searchHotels } from "../hotels";
import { searchPlaces } from "../places";

const KEY = "test-key-never-shown";
const NOW = Date.parse("2026-12-17T10:00:00Z");
const Q: FlightQuery = { origin: "Bengaluru", place: "Shillong", state: "Meghalaya", tripType: "one_way", departDate: "2027-01-15", adults: 2, cabin: "economy" };

const leg = (num: string, from: string, to: string, dep: string, arr: string, dur: number, extra: Record<string, unknown> = {}) => ({
  departure_airport: { id: from, name: `${from} airport`, time: dep }, arrival_airport: { id: to, name: `${to} airport`, time: arr },
  duration: dur, airline: num.startsWith("QP") ? "Akasa Air" : "IndiGo", flight_number: num, airplane: "Airbus A320neo", ...extra,
});
const BODY = {
  search_metadata: { google_flights_url: "https://www.google.com/travel/flights?tfs=abc" },
  best_flights: [
    { flights: [leg("QP 1343", "BLR", "GAU", "2027-01-15 15:15", "2027-01-15 18:25", 190)], layovers: [], total_duration: 190, price: 22624, departure_token: "x".repeat(40) },
  ],
  other_flights: [
    { flights: [leg("6E 503", "BLR", "CCU", "2027-01-15 09:25", "2027-01-15 12:05", 160), leg("6E 572", "CCU", "GAU", "2027-01-15 13:30", "2027-01-15 14:40", 70, { often_delayed_by_over_30_min: true })],
      layovers: [{ id: "CCU", name: "Kolkata airport", duration: 85 }], total_duration: 315, price: 21058 },
    { flights: [leg("IX 2931", "BLR", "GAU", "2027-01-15 11:10", "2027-01-15 14:20", 190)], total_duration: 190 },
    { flights: [{ airline: "Broken" }], price: 1 },
  ],
  price_insights: { lowest_price: 21058, price_level: "high", typical_price_range: [15400, 21000] },
};

function fakeFetch(respond: (url: URL) => { status?: number; body: unknown } | "throw") {
  const calls: URL[] = [];
  const fn = async (u: string) => {
    const url = new URL(u); calls.push(url);
    const r = respond(url);
    if (r === "throw") throw new Error("timeout");
    await new Promise((res) => setTimeout(res, 5));
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200 });
  };
  return { fn, calls };
}

beforeEach(() => {
  __resetKv(); __resetResearchStore();
  process.env.SERPAPI_API_KEY = KEY;
  delete process.env.SERPAPI_MONTHLY_LIMIT; delete process.env.SERPAPI_DAILY_LIMIT;
});

test("a flight search uses the gateway airports and keeps Google's values", async () => {
  const f = fakeFetch(() => ({ body: BODY }));
  const r = await searchFlights(Q, { fetchImpl: f.fn, now: NOW });
  assert.equal(r.status, "ok");
  if (r.status !== "ok") return;
  const p = f.calls[0]!.searchParams;
  assert.deepEqual([p.get("engine"), p.get("departure_id"), p.get("arrival_id"), p.get("type"), p.get("adults"), p.get("travel_class"), p.get("currency")],
    ["google_flights", "BLR", "SHL,GAU", "2", "2", "1", "INR"]);
  assert.deepEqual(r.airports.map((a) => a.code), ["SHL", "GAU"]);
  assert.equal(r.place, "Shillong");
  assert.equal(r.options.length, 3, "the malformed option is dropped, not repaired");
  const [best, twoLeg, noPrice] = r.options;
  assert.deepEqual([best!.best, best!.price, best!.stops, best!.legs[0]!.flightNumber], [true, 22624, 0, "QP 1343"]);
  assert.deepEqual([twoLeg!.stops, twoLeg!.layovers[0]!.code, twoLeg!.layovers[0]!.durationMin, twoLeg!.totalMin], [1, "CCU", 85, 315]);
  assert.deepEqual(twoLeg!.legs[1]!.notes, ["Often delayed by 30+ min"]);
  assert.equal(noPrice!.price, null, "a missing price stays missing");
  assert.equal(r.priceInsights?.level, "high");
  assert.equal(r.googleFlightsUrl, "https://www.google.com/travel/flights?tfs=abc");
  assert.equal(r.searchedAt, new Date(NOW).toISOString());
  assert.ok(!JSON.stringify(r).includes(KEY));
});

test("an origin inside the region drops its own airport from the search", async () => {
  const f = fakeFetch(() => ({ body: BODY }));
  await searchFlights({ ...Q, origin: "Guwahati" }, { fetchImpl: f.fn, now: NOW });
  assert.equal(f.calls[0]!.searchParams.get("arrival_id"), "SHL");
});

test("invalid inputs and unknown origins never spend a search", async () => {
  const f = fakeFetch(() => ({ body: BODY }));
  assert.equal(validateFlightQuery({ ...Q, departDate: "" }, NOW), "Choose a departure date.");
  assert.equal(validateFlightQuery({ ...Q, departDate: "2026-12-01" }, NOW), "The departure date has already passed.");
  assert.equal(validateFlightQuery({ ...Q, departDate: "2027-02-30" }, NOW), "Choose a departure date.");
  assert.equal(validateFlightQuery({ ...Q, departDate: "2028-06-01" }, NOW), "Flights can be searched up to about 11 months ahead.");
  assert.equal(validateFlightQuery({ ...Q, tripType: "round_trip" }, NOW), "Choose a return date.");
  assert.equal(validateFlightQuery({ ...Q, tripType: "round_trip", returnDate: "2027-01-10" }, NOW), "The return date must be on or after the departure date.");
  assert.equal(validateFlightQuery({ ...Q, adults: 0 }, NOW), "Choose between 1 and 9 travellers.");
  const bad = await searchFlights({ ...Q, departDate: "2026-12-01" }, { fetchImpl: f.fn, now: NOW });
  const noAirport = await searchFlights({ ...Q, origin: "Tawang" }, { fetchImpl: f.fn, now: NOW });
  assert.equal(bad.status, "invalid");
  assert.equal(noAirport.status, "no_origin_airport");
  assert.equal(f.calls.length, 0);
});

test("no results is an empty list, not an error", async () => {
  const f = fakeFetch(() => ({ status: 200, body: { error: "Google Flights hasn't returned any results for this query." } }));
  const r = await searchFlights(Q, { fetchImpl: f.fn, now: NOW });
  assert.ok(r.status === "ok" && r.options.length === 0);
});

test("API errors and timeouts give a plain message without provider text", async () => {
  const err = fakeFetch(() => ({ status: 500, body: { error: `Internal error for ${KEY}` } }));
  const r1 = await searchFlights(Q, { fetchImpl: err.fn, now: NOW });
  assert.equal(r1.status, "unavailable");
  assert.ok(!JSON.stringify(r1).includes(KEY));
  const slow = fakeFetch(() => "throw");
  const r2 = await searchFlights({ ...Q, adults: 1 }, { fetchImpl: slow.fn, now: NOW });
  assert.equal(r2.status, "unavailable");
});

test("exhausted credits stop further searches for a while", async () => {
  const f = fakeFetch(() => ({ status: 429, body: { error: "Your account has run out of searches." } }));
  const r1 = await searchFlights(Q, { fetchImpl: f.fn, now: NOW });
  const r2 = await searchHotels({ place: "Shillong", state: "Meghalaya", checkIn: "2027-01-15", nights: 2, adults: 2 }, { fetchImpl: f.fn, now: NOW });
  assert.equal(r1.status, "limit");
  assert.equal(r2.status, "limit");
  assert.equal(f.calls.length, 1, "no second call after running out");
});

test("identical requests share one search, and repeats come from the cache", async () => {
  const f = fakeFetch(() => ({ body: BODY }));
  const [a, b] = await Promise.all([searchFlights(Q, { fetchImpl: f.fn, now: NOW }), searchFlights(Q, { fetchImpl: f.fn, now: NOW })]);
  const c = await searchFlights(Q, { fetchImpl: f.fn, now: NOW + 60_000 });
  assert.equal(f.calls.length, 1);
  assert.ok(a.status === "ok" && b.status === "ok" && c.status === "ok");
  assert.equal(c.status === "ok" && c.searchedAt, new Date(NOW).toISOString(), "cached results keep their search time");
});

test("the monthly limit is configurable and enforced", async () => {
  process.env.SERPAPI_MONTHLY_LIMIT = "1";
  const f = fakeFetch(() => ({ body: BODY }));
  const first = await searchFlights(Q, { fetchImpl: f.fn, now: NOW });
  const second = await searchFlights({ ...Q, departDate: "2027-01-16" }, { fetchImpl: f.fn, now: NOW });
  assert.equal(first.status, "ok");
  assert.equal(second.status, "limit");
  assert.equal(f.calls.length, 1);
});

test("the monthly limit defaults to the plan's 250 searches", async () => {
  const { monthlyLimit } = await import("../client");
  assert.equal(monthlyLimit(), 250);
});

test("reaching the monthly limit emails one alert, and only when a mail key is set", async () => {
  process.env.SERPAPI_MONTHLY_LIMIT = "1";
  const mails: { to: string[]; subject: string; text: string }[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    assert.equal(String(url), "https://api.resend.com/emails");
    mails.push(JSON.parse(String(init?.body)));
    return new Response("{}", { status: 200 });
  }) as typeof fetch;
  try {
    // No key: nothing is sent, the search still works.
    delete process.env.RESEND_API_KEY;
    const f = fakeFetch(() => ({ body: BODY }));
    assert.equal((await searchFlights(Q, { fetchImpl: f.fn, now: NOW })).status, "ok");
    assert.equal(mails.length, 0);

    // With a key: the search that reaches the limit sends one email; later refusals send none.
    __resetKv();
    process.env.RESEND_API_KEY = "re_test_never_shown";
    assert.equal((await searchFlights(Q, { fetchImpl: f.fn, now: NOW })).status, "ok");
    assert.equal((await searchFlights({ ...Q, departDate: "2027-01-16" }, { fetchImpl: f.fn, now: NOW })).status, "limit");
    assert.equal(mails.length, 1);
    assert.deepEqual(mails[0]!.to, ["support@rhinotrek.in"]);
    assert.match(mails[0]!.subject, /SerpApi monthly limit reached \(1\/1, 2026-12\)/);
    assert.ok(!JSON.stringify(mails).includes(KEY), "the SerpApi key never appears in the email");
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.RESEND_API_KEY;
  }
});

test("return flights need a round trip and a well-formed token", async () => {
  const f = fakeFetch(() => ({ body: { other_flights: [{ flights: [leg("QP 1344", "GAU", "BLR", "2027-01-20 19:05", "2027-01-20 22:20", 195)], price: 20518 }] } }));
  const rt: FlightQuery = { ...Q, tripType: "round_trip", returnDate: "2027-01-20" };
  assert.equal((await searchReturnFlights(Q, "x".repeat(40), { fetchImpl: f.fn, now: NOW })).status, "invalid");
  assert.equal((await searchReturnFlights(rt, "bad token!", { fetchImpl: f.fn, now: NOW })).status, "invalid");
  const r = await searchReturnFlights(rt, "x".repeat(40), { fetchImpl: f.fn, now: NOW });
  assert.ok(r.status === "ok" && r.options[0]!.legs[0]!.flightNumber === "QP 1344");
  assert.equal(f.calls[0]!.searchParams.get("departure_token"), "x".repeat(40));
  assert.equal(f.calls[0]!.searchParams.get("return_date"), "2027-01-20");
});

test("hotels need dates and keep Google's prices; unsafe links are dropped", async () => {
  const f = fakeFetch(() => ({ body: { properties: [
    { name: "Zostel Shillong", link: "https://www.zostel.com/", overall_rating: 4.6, reviews: 1745, rate_per_night: { extracted_lowest: 2965 }, total_rate: { extracted_lowest: 5930 }, images: [{ thumbnail: "https://lh3.googleusercontent.com/x" }] },
    { type: "vacation rental", name: "Pine Hill", link: "http://insecure.example" },
  ] } }));
  const missing = await searchHotels({ place: "Shillong", state: "Meghalaya", checkIn: "", nights: 2, adults: 2 }, { fetchImpl: f.fn, now: NOW });
  assert.equal(missing.status, "invalid");
  const r = await searchHotels({ place: "Shillong", state: "Meghalaya", checkIn: "2027-01-15", nights: 3, adults: 2 }, { fetchImpl: f.fn, now: NOW });
  assert.ok(r.status === "ok");
  if (r.status !== "ok") return;
  assert.equal(r.checkOut, "2027-01-18");
  assert.deepEqual([r.hotels[0]!.pricePerNight, r.hotels[1]!.link, r.hotels[1]!.kind, r.hotels[1]!.pricePerNight], [2965, null, "rental", null]);
  assert.equal(f.calls.length, 1);
});

test("places come from Google Maps near the destination, without opening status", async () => {
  const f = fakeFetch(() => ({ body: { local_results: [
    { title: "Elephant Falls", place_id: "ChIJabc123", type: "Tourist attraction", rating: 4.4, reviews: 23916, thumbnail: "https://lh5.googleusercontent.com/p", open_state: "Closed ⋅ Opens 9 AM", address: "Upper, Shillong" },
  ] } }));
  const r = await searchPlaces({ place: "Shillong", state: "Meghalaya", coords: [25.5788, 91.8933] }, { fetchImpl: f.fn, now: NOW });
  const p = f.calls[0]!.searchParams;
  assert.deepEqual([p.get("engine"), p.get("ll")], ["google_maps", "@25.5788,91.8933,12z"]);
  assert.ok(r.status === "ok");
  if (r.status !== "ok") return;
  assert.equal(r.sights[0]!.description, "Tourist attraction");
  assert.ok(!JSON.stringify(r).includes("Closed"));
  assert.ok(r.sights[0]!.link?.startsWith("https://www.google.com/maps/search/?api=1&query=Elephant+Falls&query_place_id=ChIJabc123"));
});

test("without a key nothing is searched", async () => {
  delete process.env.SERPAPI_API_KEY;
  const f = fakeFetch(() => ({ body: BODY }));
  assert.equal((await searchFlights(Q, { fetchImpl: f.fn, now: NOW })).status, "unavailable");
  assert.equal(f.calls.length, 0);
});
