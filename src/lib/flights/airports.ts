import type { NEState } from "../places/northeast";

/**
 * Commercial airports in and serving Northeast India (IATA codes). Used to
 * look up recent fares; whether any airline flies there right now is decided
 * by the fare data, not by this list. Bagdogra is in West Bengal but is the
 * usual airport for Sikkim.
 */
export interface Airport {
  code: string;
  city: string;
  state: string;
}

export const AIRPORTS: Record<string, Airport> = {
  GAU: { code: "GAU", city: "Guwahati", state: "Assam" },
  JRH: { code: "JRH", city: "Jorhat", state: "Assam" },
  DIB: { code: "DIB", city: "Dibrugarh", state: "Assam" },
  IXS: { code: "IXS", city: "Silchar", state: "Assam" },
  TEZ: { code: "TEZ", city: "Tezpur", state: "Assam" },
  IXI: { code: "IXI", city: "North Lakhimpur (Lilabari)", state: "Assam" },
  RUP: { code: "RUP", city: "Dhubri (Rupsi)", state: "Assam" },
  HGI: { code: "HGI", city: "Itanagar (Donyi Polo)", state: "Arunachal Pradesh" },
  IXT: { code: "IXT", city: "Pasighat", state: "Arunachal Pradesh" },
  TEI: { code: "TEI", city: "Tezu", state: "Arunachal Pradesh" },
  SHL: { code: "SHL", city: "Shillong", state: "Meghalaya" },
  PYG: { code: "PYG", city: "Pakyong", state: "Sikkim" },
  IXB: { code: "IXB", city: "Bagdogra", state: "West Bengal" },
  DMU: { code: "DMU", city: "Dimapur", state: "Nagaland" },
  IMF: { code: "IMF", city: "Imphal", state: "Manipur" },
  AJL: { code: "AJL", city: "Aizawl (Lengpui)", state: "Mizoram" },
  IXA: { code: "IXA", city: "Agartala", state: "Tripura" },
};

/**
 * Airports checked for each destination state: the state's own airports, then
 * commonly used gateways (Guwahati is the region's main hub). Labelled in the
 * UI as airports "in or serving" the state, never as the nearest airport.
 */
export const STATE_AIRPORTS: Record<NEState, { inState: string[]; gateways: string[] }> = {
  Assam: { inState: ["GAU", "JRH", "DIB", "IXS", "TEZ", "IXI", "RUP"], gateways: [] },
  "Arunachal Pradesh": { inState: ["HGI", "IXT", "TEI"], gateways: ["GAU", "DIB"] },
  Meghalaya: { inState: ["SHL"], gateways: ["GAU"] },
  Sikkim: { inState: ["PYG"], gateways: ["IXB"] },
  Nagaland: { inState: ["DMU"], gateways: ["GAU"] },
  Manipur: { inState: ["IMF"], gateways: [] },
  Mizoram: { inState: ["AJL"], gateways: [] },
  Tripura: { inState: ["IXA"], gateways: [] },
};

export function airportsForState(state: NEState): Airport[] {
  const { inState, gateways } = STATE_AIRPORTS[state];
  return [...inState, ...gateways].map((c) => AIRPORTS[c]!).filter(Boolean);
}
