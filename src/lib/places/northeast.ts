/**
 * Curated place catalogue for Northeast India — the eight states and a
 * short, well-known list of destinations in each. Used by the homepage
 * journey search for suggestions and to hand a chosen destination over
 * to the Trip Planner (which plans at state level).
 *
 * Deliberately hand-maintained and conservative: only established place
 * names, each mapped to the state it is in. No coordinates, distances or
 * travel facts live here — the future Route Explorer needs verified data
 * sources for those.
 *
 * Pure data + helpers, safe for both server and client code.
 */

export const NE_STATES = [
  "Arunachal Pradesh",
  "Assam",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Sikkim",
  "Tripura",
] as const;

export type NEState = (typeof NE_STATES)[number];

/** States the existing Trip Planner can plan today (it has season, permit and budget data for these). */
export const PLANNER_STATES: readonly NEState[] = [
  "Meghalaya",
  "Arunachal Pradesh",
  "Sikkim",
  "Assam",
  "Manipur",
  "Mizoram",
  "Nagaland",
];

export interface NEDestination {
  name: string;
  state: NEState;
  aliases?: string[];
}

export const NE_DESTINATIONS: NEDestination[] = [
  // Assam
  { name: "Guwahati", state: "Assam" },
  { name: "Kaziranga", state: "Assam" },
  { name: "Majuli", state: "Assam" },
  { name: "Tezpur", state: "Assam" },
  { name: "Jorhat", state: "Assam" },
  { name: "Dibrugarh", state: "Assam" },
  { name: "Silchar", state: "Assam" },
  { name: "Haflong", state: "Assam" },
  // Arunachal Pradesh
  { name: "Tawang", state: "Arunachal Pradesh" },
  { name: "Itanagar", state: "Arunachal Pradesh" },
  { name: "Ziro", state: "Arunachal Pradesh" },
  { name: "Bomdila", state: "Arunachal Pradesh" },
  { name: "Dirang", state: "Arunachal Pradesh" },
  { name: "Sela Pass", state: "Arunachal Pradesh" },
  { name: "Bhalukpong", state: "Arunachal Pradesh" },
  { name: "Pasighat", state: "Arunachal Pradesh" },
  { name: "Namdapha", state: "Arunachal Pradesh" },
  // Meghalaya
  { name: "Shillong", state: "Meghalaya" },
  { name: "Cherrapunji", state: "Meghalaya", aliases: ["Sohra", "Cherrapunjee"] },
  { name: "Dawki", state: "Meghalaya" },
  { name: "Mawlynnong", state: "Meghalaya" },
  { name: "Nongjrong", state: "Meghalaya" },
  { name: "Wari Chora", state: "Meghalaya", aliases: ["Warichora"] },
  { name: "Mawsynram", state: "Meghalaya" },
  { name: "Jowai", state: "Meghalaya" },
  { name: "Laitlum", state: "Meghalaya" },
  { name: "Mawphlang", state: "Meghalaya" },
  // Sikkim
  { name: "Gangtok", state: "Sikkim" },
  { name: "Pelling", state: "Sikkim" },
  { name: "Lachung", state: "Sikkim" },
  { name: "Lachen", state: "Sikkim" },
  { name: "Namchi", state: "Sikkim" },
  { name: "Ravangla", state: "Sikkim" },
  { name: "Yuksom", state: "Sikkim" },
  { name: "Tsomgo Lake", state: "Sikkim", aliases: ["Tsomgo", "Changu Lake"] },
  { name: "Nathu La", state: "Sikkim" },
  // Nagaland
  { name: "Kohima", state: "Nagaland" },
  { name: "Dimapur", state: "Nagaland" },
  { name: "Khonoma", state: "Nagaland" },
  { name: "Dzükou Valley", state: "Nagaland", aliases: ["Dzukou Valley", "Dzukou"] },
  { name: "Mokokchung", state: "Nagaland" },
  // Manipur
  { name: "Imphal", state: "Manipur" },
  { name: "Loktak Lake", state: "Manipur", aliases: ["Loktak"] },
  { name: "Moirang", state: "Manipur" },
  { name: "Ukhrul", state: "Manipur" },
  // Mizoram
  { name: "Aizawl", state: "Mizoram" },
  { name: "Champhai", state: "Mizoram" },
  { name: "Reiek", state: "Mizoram" },
  { name: "Lunglei", state: "Mizoram" },
  // Tripura
  { name: "Agartala", state: "Tripura" },
  { name: "Unakoti", state: "Tripura" },
  { name: "Neermahal", state: "Tripura" },
];

/** Common departure cities outside the Northeast — suggestions only; any typed origin is accepted. */
export const ORIGIN_CITIES: string[] = [
  "Delhi",
  "Mumbai",
  "Bengaluru",
  "Kolkata",
  "Chennai",
  "Hyderabad",
  "Pune",
  "Ahmedabad",
  "Jaipur",
  "Lucknow",
  "Bhubaneswar",
  "Siliguri",
  "Bagdogra",
];

export interface PlaceSuggestion {
  label: string;
  /** Secondary line, e.g. the state a destination is in. */
  detail?: string;
}

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

/** All Northeast destinations plus the eight states themselves, as suggestions. */
export const DESTINATION_SUGGESTIONS: PlaceSuggestion[] = [
  ...NE_DESTINATIONS.map((d) => ({ label: d.name, detail: d.state })),
  ...NE_STATES.map((s) => ({ label: s, detail: "State" })),
];

/** Origins: major Indian cities, then Northeast places (for journeys within the region). */
export const ORIGIN_SUGGESTIONS: PlaceSuggestion[] = [
  ...ORIGIN_CITIES.map((c) => ({ label: c })),
  ...NE_DESTINATIONS.map((d) => ({ label: d.name, detail: d.state })),
];

/** Prefix matches first, then word/substring matches; accent- and case-insensitive. */
export function filterSuggestions(list: PlaceSuggestion[], query: string, limit = 6): PlaceSuggestion[] {
  const q = norm(query);
  if (!q) return list.slice(0, limit);
  const starts: PlaceSuggestion[] = [];
  const contains: PlaceSuggestion[] = [];
  for (const item of list) {
    const l = norm(item.label);
    if (l === q) continue; // already fully typed — no need to suggest it again
    if (l.startsWith(q)) starts.push(item);
    else if (l.includes(q) || (item.detail && norm(item.detail).startsWith(q))) contains.push(item);
  }
  return [...starts, ...contains].slice(0, limit);
}

export interface ResolvedDestination {
  /** Canonical display name, e.g. "Tawang" or "Meghalaya". */
  name: string;
  state: NEState;
}

/** Resolves free text to a Northeast destination or state; null when it isn't one we know. */
export function resolveNortheastDestination(input: string): ResolvedDestination | null {
  const q = norm(input.split(",")[0] ?? "");
  if (!q) return null;
  const state = NE_STATES.find((s) => norm(s) === q || (s === "Arunachal Pradesh" && q === "arunachal"));
  if (state) return { name: state, state };
  const dest = NE_DESTINATIONS.find(
    (d) => norm(d.name) === q || d.aliases?.some((a) => norm(a) === q)
  );
  return dest ? { name: dest.name, state: dest.state } : null;
}

export function isPlannerState(state: string): boolean {
  return (PLANNER_STATES as readonly string[]).includes(state);
}
