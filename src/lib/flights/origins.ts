/**
 * Departure airports for the cities people start from. Replaces the
 * Travelpayouts city search: a fixed list, so no lookup call is needed.
 * A city that isn't listed gets a clear "no airport matched" message rather
 * than a guess. Codes are IATA airport codes; Goa has two airports.
 */
import { AIRPORTS } from "./airports";
import { normName } from "../places/match";

export interface OriginAirport {
  /** One or more IATA codes, comma-separated, as Google Flights accepts. */
  codes: string;
  name: string;
}

const CITY_AIRPORTS: Record<string, OriginAirport> = {
  delhi: { codes: "DEL", name: "Delhi" },
  "new delhi": { codes: "DEL", name: "Delhi" },
  mumbai: { codes: "BOM", name: "Mumbai" },
  bengaluru: { codes: "BLR", name: "Bengaluru" },
  kolkata: { codes: "CCU", name: "Kolkata" },
  chennai: { codes: "MAA", name: "Chennai" },
  hyderabad: { codes: "HYD", name: "Hyderabad" },
  pune: { codes: "PNQ", name: "Pune" },
  ahmedabad: { codes: "AMD", name: "Ahmedabad" },
  jaipur: { codes: "JAI", name: "Jaipur" },
  lucknow: { codes: "LKO", name: "Lucknow" },
  bhubaneswar: { codes: "BBI", name: "Bhubaneswar" },
  kochi: { codes: "COK", name: "Kochi" },
  thiruvananthapuram: { codes: "TRV", name: "Thiruvananthapuram" },
  kozhikode: { codes: "CCJ", name: "Kozhikode" },
  goa: { codes: "GOI,GOX", name: "Goa" },
  chandigarh: { codes: "IXC", name: "Chandigarh" },
  amritsar: { codes: "ATQ", name: "Amritsar" },
  srinagar: { codes: "SXR", name: "Srinagar" },
  jammu: { codes: "IXJ", name: "Jammu" },
  leh: { codes: "IXL", name: "Leh" },
  varanasi: { codes: "VNS", name: "Varanasi" },
  patna: { codes: "PAT", name: "Patna" },
  gaya: { codes: "GAY", name: "Gaya" },
  darbhanga: { codes: "DBR", name: "Darbhanga" },
  ranchi: { codes: "IXR", name: "Ranchi" },
  raipur: { codes: "RPR", name: "Raipur" },
  nagpur: { codes: "NAG", name: "Nagpur" },
  indore: { codes: "IDR", name: "Indore" },
  bhopal: { codes: "BHO", name: "Bhopal" },
  visakhapatnam: { codes: "VTZ", name: "Visakhapatnam" },
  vijayawada: { codes: "VGA", name: "Vijayawada" },
  tirupati: { codes: "TIR", name: "Tirupati" },
  coimbatore: { codes: "CJB", name: "Coimbatore" },
  madurai: { codes: "IXM", name: "Madurai" },
  tiruchirappalli: { codes: "TRZ", name: "Tiruchirappalli" },
  mangaluru: { codes: "IXE", name: "Mangaluru" },
  mysuru: { codes: "MYQ", name: "Mysuru" },
  hubballi: { codes: "HBX", name: "Hubballi" },
  belagavi: { codes: "IXG", name: "Belagavi" },
  surat: { codes: "STV", name: "Surat" },
  vadodara: { codes: "BDQ", name: "Vadodara" },
  rajkot: { codes: "HSR", name: "Rajkot" },
  udaipur: { codes: "UDR", name: "Udaipur" },
  jodhpur: { codes: "JDH", name: "Jodhpur" },
  dehradun: { codes: "DED", name: "Dehradun" },
  gorakhpur: { codes: "GOP", name: "Gorakhpur" },
  prayagraj: { codes: "IXD", name: "Prayagraj" },
  agra: { codes: "AGR", name: "Agra" },
  kanpur: { codes: "KNU", name: "Kanpur" },
  durgapur: { codes: "RDP", name: "Durgapur" },
  "port blair": { codes: "IXZ", name: "Port Blair" },
  bagdogra: { codes: "IXB", name: "Bagdogra" },
};

/** Former names, short forms, and places served by a nearby city's airport. */
const ALIASES: Record<string, string> = {
  bangalore: "bengaluru", bombay: "mumbai", calcutta: "kolkata", madras: "chennai", poona: "pune",
  trivandrum: "thiruvananthapuram", cochin: "kochi", ernakulam: "kochi", calicut: "kozhikode", baroda: "vadodara",
  vizag: "visakhapatnam", trichy: "tiruchirappalli", mangalore: "mangaluru", mysore: "mysuru", hubli: "hubballi",
  belgaum: "belagavi", allahabad: "prayagraj", panaji: "goa", siliguri: "bagdogra",
  gurgaon: "delhi", gurugram: "delhi", noida: "delhi", ghaziabad: "delhi", faridabad: "delhi",
  "navi mumbai": "mumbai", thane: "mumbai", howrah: "kolkata", secunderabad: "hyderabad",
};

/** Northeast airports by the city name people type, e.g. "Itanagar" for HGI. */
const NE_BY_CITY: Record<string, OriginAirport> = Object.fromEntries(
  Object.values(AIRPORTS).flatMap((a) => {
    const names = [a.city.replace(/\s*\(.*\)$/, ""), ...(a.city.match(/\(([^)]+)\)/)?.slice(1) ?? [])];
    return names.map((n) => [normName(n), { codes: a.code, name: a.city }] as const);
  }),
);

/** Airport(s) for a typed departure city, or null when it isn't one Rhinotrek knows. */
export function resolveOriginAirport(input: string): OriginAirport | null {
  const q = normName(input.split(",")[0] ?? "");
  if (!q) return null;
  const key = ALIASES[q] ?? q;
  return CITY_AIRPORTS[key] ?? NE_BY_CITY[key] ?? null;
}
