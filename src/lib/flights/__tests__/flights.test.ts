import { test } from "node:test";
import assert from "node:assert/strict";
import { airportsForState } from "../airports";
import { resolveOriginAirport } from "../origins";
import { placeMatches } from "../../places/match";

test("every state has airports, and Sikkim includes Bagdogra", () => {
  for (const st of ["Assam", "Arunachal Pradesh", "Meghalaya", "Sikkim", "Nagaland", "Manipur", "Mizoram", "Tripura"] as const) {
    assert.ok(airportsForState(st).length > 0, st);
  }
  assert.ok(airportsForState("Sikkim").some((a) => a.code === "IXB"));
  assert.deepEqual(airportsForState("Meghalaya").map((a) => a.code), ["SHL", "GAU"], "Shillong, then the Guwahati gateway");
});

test("origin cities map to their airports, including former names and nearby cities", () => {
  assert.equal(resolveOriginAirport("Bengaluru")?.codes, "BLR");
  assert.equal(resolveOriginAirport("bangalore")?.codes, "BLR");
  assert.equal(resolveOriginAirport("Gurgaon")?.codes, "DEL");
  assert.equal(resolveOriginAirport("Siliguri")?.codes, "IXB");
  assert.equal(resolveOriginAirport("Goa")?.codes, "GOI,GOX");
  assert.equal(resolveOriginAirport("Guwahati")?.codes, "GAU");
  assert.equal(resolveOriginAirport("Itanagar")?.codes, "HGI");
  assert.equal(resolveOriginAirport("Delhi, India")?.codes, "DEL");
  assert.equal(resolveOriginAirport("Tawang"), null, "no airport is guessed");
  assert.equal(resolveOriginAirport(""), null);
});

test("city matches must share the typed name; unrelated guesses are rejected", () => {
  assert.ok(placeMatches("Delhi", "New Delhi"));
  assert.ok(placeMatches("kolkata", "Kolkata"));
  assert.ok(placeMatches("Beng", "Bengaluru"));
  assert.equal(placeMatches("Tawang", "Nha Trang"), false);
  assert.equal(placeMatches("Noida", "Hanoi"), false);
});
