import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { __resetKv, __resetResearchStore } from "../../intelligence/cache";
import { addDays, getTrains, journeyDate, nearbyDates, parseTrain, titleCase, trainErrorDetail } from "../railcore";
import { stationsForState } from "../stations";

const NOW = new Date("2026-12-11T10:00:00Z");
const KEY = "rk_test_not_a_real_key";
const train = (over: Record<string, unknown> = {}) => ({
  train_number: "15910", train_name: "AVADH ASSAM EXP", extended_train_name: "Avadh Assam Express",
  from_station_code: "DLI", from_station_name: "Old Delhi", to_station_code: "GHY", to_station_name: "Guwahati",
  departure_time: "07:22", arrival_time: "00:55", duration_minutes: 2493, classes: ["SL", "3A", "2A", "1A"],
  running_days: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
  availability_summary: [
    { class_code: "3A", status: "WAITLIST", text: "RLWL75/WL34", fare: 2050 },
    { class_code: "SL", status: "WAITLIST", text: "RLWL103/WL71", fare: 800 },
  ],
  ...over,
});
const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200 });
const err = (status: number, code: string) => new Response(JSON.stringify({ success: false, error: { code } }), { status });
const DELHI = { results: [{ station_code: "NDLS", station_name: "NEW DELHI", display_name: "New Delhi", city: "Delhi", is_major: true }] };

beforeEach(() => { __resetKv(); __resetResearchStore(); delete process.env.RAIL_CORE_DAILY_BUDGET; });

test("a valid train keeps its real times, fares (cheapest first) and arrival day", () => {
  const t = parseTrain(train())!;
  assert.equal(t.name, "Avadh Assam Express");
  assert.equal(t.arrivalDayOffset, 2);
  assert.deepEqual(t.fares, [{ classCode: "SL", fare: 800 }, { classCode: "3A", fare: 2050 }]);
  assert.equal(t.runningDays.length, 7);
  assert.equal(JSON.stringify(t).includes("WAITLIST"), false, "seat status is never kept");
});

test("malformed or inconsistent trains are dropped, never repaired", () => {
  assert.equal(parseTrain(train({ train_number: 15910 })), null);
  assert.equal(parseTrain(train({ departure_time: "7:22" })), null);
  assert.equal(parseTrain(train({ duration_minutes: 0 })), null);
  assert.equal(parseTrain(train({ arrival_time: "01:55" })), null, "arrival must match departure + duration");
  assert.equal(parseTrain(train({ to_station_code: "<x>" })), null);
  const t = parseTrain(train({ availability_summary: [{ class_code: "CC", fare: 900 }, { class_code: "SL", fare: -1 }] }))!;
  assert.deepEqual(t.fares, [], "fares for classes the train lacks, or invalid fares, are dropped");
  assert.equal(parseTrain(train({ extended_train_name: "" }))!.name, "Avadh Assam Exp");
});

test("every state has a railhead; Sikkim uses New Jalpaiguri", () => {
  for (const s of ["Assam", "Arunachal Pradesh", "Meghalaya", "Sikkim", "Nagaland", "Manipur", "Mizoram", "Tripura"] as const) {
    assert.ok(stationsForState(s).length > 0, s);
  }
  assert.equal(stationsForState("Sikkim")[0]!.code, "NJP");
});

test("the trip date is used when it is upcoming; otherwise a sample date", () => {
  assert.deepEqual(journeyDate("2027-01-10", NOW), { date: "2027-01-10", isTripDate: true });
  assert.deepEqual(journeyDate("2026-12-01", NOW), { date: "2026-12-25", isTripDate: false });
  assert.deepEqual(journeyDate("2027-12-01", NOW), { date: "2026-12-25", isTripDate: false });
  assert.deepEqual(journeyDate("nonsense", NOW), { date: "2026-12-25", isTripDate: false });
});

test("trains are fetched with the key in a header, then served from cache", async () => {
  const calls: { url: string; key: string | null }[] = [];
  const fetchImpl = async (url: string, init?: RequestInit) => {
    calls.push({ url, key: new Headers(init?.headers).get("X-RailCore-Key") });
    return url.includes("/stations/search") ? ok(DELHI) : ok({ trains: [train(), train({ train_number: "bad" })] });
  };
  const r = await getTrains({ origin: "Delhi", state: "Meghalaya", now: NOW, fetchImpl, apiKey: KEY });
  assert.equal(r.status, "ok");
  if (r.status !== "ok") return;
  assert.equal(r.origin.code, "NDLS");
  assert.equal(r.stations[0]!.station.code, "GHY");
  assert.equal(r.stations[0]!.trains.length, 1);
  assert.ok(calls.every((c) => c.key === KEY && !c.url.includes(KEY)), "key only in the header");
  const route = new URL(calls[1]!.url);
  assert.equal(route.searchParams.get("date"), "2026-12-25");
  assert.equal(route.searchParams.get("match"), "city");
  await getTrains({ origin: "Delhi", state: "Meghalaya", now: NOW, fetchImpl, apiKey: KEY });
  assert.equal(calls.length, 2, "second lookup is cached");
});

test("an unrelated station match is rejected rather than guessed", async () => {
  const fetchImpl = async () => ok({ results: [{ station_code: "TNC", station_name: "TRICHY", city: "Tiruchirappalli" }] });
  const r = await getTrains({ origin: "Tawangpur", state: "Assam", now: NOW, fetchImpl, apiKey: KEY });
  assert.equal(r.status, "no_origin_station");
});

test("no trains is an empty result, not an error; failures are unavailable", async () => {
  const none = async (url: string) => (url.includes("/stations/search") ? ok(DELHI) : err(404, "NO_TRAINS_FOUND"));
  const r = await getTrains({ origin: "Delhi", state: "Tripura", now: NOW, fetchImpl: none, apiKey: KEY });
  assert.equal(r.status, "ok");
  if (r.status === "ok") assert.deepEqual(r.noTrains.map((s) => s.code), ["AGTL"]);

  __resetKv();
  let detail = "";
  const down = async (url: string) => (url.includes("/stations/search") ? ok(DELHI) : err(503, "UPSTREAM_UNAVAILABLE"));
  const r2 = await getTrains({ origin: "Delhi", state: "Tripura", now: NOW, fetchImpl: down, apiKey: KEY, onError: (d) => { detail = d; } });
  assert.equal(r2.status, "unavailable");
  assert.equal(detail, "503 UPSTREAM_UNAVAILABLE");
});

test("the daily RailCore budget stops further calls", async () => {
  process.env.RAIL_CORE_DAILY_BUDGET = "1";
  let n = 0;
  const fetchImpl = async (url: string) => { n++; return url.includes("/stations/search") ? ok(DELHI) : ok({ trains: [train()] }); };
  const r = await getTrains({ origin: "Delhi", state: "Meghalaya", now: NOW, fetchImpl, apiKey: KEY });
  assert.equal(n, 1, "only the station search was allowed");
  assert.equal(r.status, "unavailable");
  assert.equal(trainErrorDetail(new Error("x")), "Error");
});

test("without a key nothing is fetched", async () => {
  let n = 0;
  const r = await getTrains({ origin: "Delhi", state: "Assam", now: NOW, fetchImpl: async () => { n++; return ok({}); }, apiKey: "" });
  assert.equal(r.status, "unavailable");
  assert.equal(n, 0);
});

test("station names are title-cased, keeping abbreviations", () => {
  assert.equal(titleCase("KSR BENGALURU"), "KSR Bengaluru");
  assert.equal(titleCase("NEW JALPAIGURI JN."), "New Jalpaiguri Jn");
  assert.equal(titleCase("HAZRAT NIZAMUDDIN JN"), "Hazrat Nizamuddin Jn");
  assert.equal(titleCase("AVADH ASSAM EXP"), "Avadh Assam Exp");
});

const BLR = { results: [{ station_code: "SBC", station_name: "KSR BENGALURU", city: "Bengaluru", is_major: true }] };
const routeDate = (url: string) => new URL(url).searchParams.get("date");

test("nearby dates go outwards from the date, later first, never before today", () => {
  assert.deepEqual(nearbyDates("2027-01-11", "2026-12-11"), ["2027-01-12", "2027-01-10", "2027-01-13", "2027-01-09", "2027-01-14", "2027-01-08"]);
  assert.deepEqual(nearbyDates("2026-12-12", "2026-12-11"), ["2026-12-13", "2026-12-11", "2026-12-14", "2026-12-15"]);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("when the trip date has no trains, the closest date with trains is shown", async () => {
  const dates: string[] = [];
  // Like Bengaluru → Guwahati: nothing on Monday 11 Jan, trains from Tuesday.
  const fetchImpl = async (url: string) => {
    if (url.includes("/stations/search")) return ok(BLR);
    dates.push(routeDate(url)!);
    return routeDate(url) === "2027-01-12" ? ok({ trains: [train({ from_station_code: "SMVB" })] }) : err(404, "NO_TRAINS_FOUND");
  };
  const r = await getTrains({ origin: "Bengaluru", state: "Meghalaya", startDate: "2027-01-11", now: NOW, fetchImpl, apiKey: KEY });
  assert.equal(r.status, "ok");
  if (r.status !== "ok") return;
  assert.equal(r.date, "2027-01-11", "the date asked for is kept");
  assert.equal(r.stations[0]!.date, "2027-01-12");
  assert.equal(r.searchedDays, 3);
  assert.deepEqual(dates, ["2027-01-11", "2027-01-12"], "stops at the first date with trains");
});

test("nearby dates aren't searched when another railhead has trains on the date", async () => {
  const calls: string[] = [];
  const fetchImpl = async (url: string) => {
    if (url.includes("/stations/search")) return ok(BLR);
    calls.push(url);
    return new URL(url).searchParams.get("to") === "GHY" ? ok({ trains: [train()] }) : err(404, "NO_TRAINS_FOUND");
  };
  const r = await getTrains({ origin: "Bengaluru", state: "Assam", startDate: "2027-01-15", now: NOW, fetchImpl, apiKey: KEY });
  assert.equal(r.status, "ok");
  if (r.status !== "ok") return;
  assert.equal(calls.length, 2, "one request per railhead, no nearby search");
  assert.deepEqual(r.noTrains.map((s) => s.code), ["DBRG"]);
  assert.equal(r.searchedDays, 0);
});

test("the nearby search stops when the daily budget runs out", async () => {
  process.env.RAIL_CORE_DAILY_BUDGET = "3";
  let errorDetail = "";
  const fetchImpl = async (url: string) => (url.includes("/stations/search") ? ok(BLR) : err(404, "NO_TRAINS_FOUND"));
  const r = await getTrains({ origin: "Bengaluru", state: "Tripura", startDate: "2027-01-11", now: NOW, fetchImpl, apiKey: KEY, onError: (d) => { errorDetail = d; } });
  assert.equal(r.status, "ok");
  if (r.status === "ok") assert.deepEqual(r.noTrains.map((s) => s.code), ["AGTL"]);
  assert.equal(errorDetail, "daily_budget");
});
