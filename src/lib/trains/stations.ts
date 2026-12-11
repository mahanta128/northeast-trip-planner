/**
 * Railheads for each Northeast state. Codes were checked against RailCore's
 * station search (Dec 2026). Each state lists at most two stations, in order:
 * the railhead in the state when there is one, then the main gateway. Every
 * station looked up costs one RailCore request, so the list is kept short.
 */
import type { NEState } from "../places/northeast";

export interface Station {
  code: string;
  name: string;
  /** State the station is in (Sikkim's railhead, New Jalpaiguri, is in West Bengal). */
  state: string;
}

export const STATIONS: Record<string, Station> = {
  GHY: { code: "GHY", name: "Guwahati", state: "Assam" },
  DBRG: { code: "DBRG", name: "Dibrugarh", state: "Assam" },
  NHLN: { code: "NHLN", name: "Naharlagun", state: "Arunachal Pradesh" },
  NJP: { code: "NJP", name: "New Jalpaiguri", state: "West Bengal" },
  DMV: { code: "DMV", name: "Dimapur", state: "Nagaland" },
  JRBM: { code: "JRBM", name: "Jiribam", state: "Manipur" },
  SANG: { code: "SANG", name: "Sairang", state: "Mizoram" },
  AGTL: { code: "AGTL", name: "Agartala", state: "Tripura" },
};

const STATE_STATIONS: Record<NEState, string[]> = {
  Assam: ["GHY", "DBRG"],
  "Arunachal Pradesh": ["NHLN", "GHY"],
  Meghalaya: ["GHY"], // no passenger railhead near Shillong; Guwahati is about 100 km by road
  Sikkim: ["NJP"], // Sikkim has no railway; New Jalpaiguri (West Bengal) is the usual railhead
  Nagaland: ["DMV"],
  Manipur: ["JRBM", "DMV"], // Imphal has no station yet; Jiribam and Dimapur are the railheads
  Mizoram: ["SANG", "GHY"],
  Tripura: ["AGTL"],
};

export function stationsForState(state: NEState): Station[] {
  return (STATE_STATIONS[state] ?? []).map((c) => STATIONS[c]).filter((s): s is Station => Boolean(s));
}
