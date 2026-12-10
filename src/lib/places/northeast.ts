/**
 * Curated place catalogue for Northeast India — the eight states and their
 * main towns, district headquarters and established travel destinations. Used by the homepage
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
  { name: "Sivasagar", state: "Assam", aliases: ["Sibsagar"] },
  { name: "Manas National Park", state: "Assam", aliases: ["Manas"] },
  { name: "Nameri National Park", state: "Assam", aliases: ["Nameri"] },
  { name: "Pobitora Wildlife Sanctuary", state: "Assam", aliases: ["Pobitora"] },
  { name: "Dibru-Saikhowa National Park", state: "Assam", aliases: ["Dibru-Saikhowa"] },
  { name: "Tinsukia", state: "Assam" },
  { name: "Digboi", state: "Assam" },
  { name: "Bongaigaon", state: "Assam" },
  { name: "Nagaon", state: "Assam" },
  { name: "Goalpara", state: "Assam" },
  { name: "Barpeta", state: "Assam" },
  { name: "Diphu", state: "Assam" },
  { name: "North Lakhimpur", state: "Assam" },
  { name: "Hajo", state: "Assam" },
  { name: "Sualkuchi", state: "Assam" },
  { name: "Umrangso", state: "Assam" },
  { name: "Dhubri", state: "Assam" },
  { name: "Karimganj", state: "Assam" },
  { name: "Golaghat", state: "Assam" },
  { name: "Kokrajhar", state: "Assam" },
  { name: "Chandubi Lake", state: "Assam", aliases: ["Chandubi"] },
  // Arunachal Pradesh
  { name: "Tawang", state: "Arunachal Pradesh" },
  { name: "Itanagar", state: "Arunachal Pradesh" },
  { name: "Naharlagun", state: "Arunachal Pradesh" },
  { name: "Ziro", state: "Arunachal Pradesh" },
  { name: "Bomdila", state: "Arunachal Pradesh" },
  { name: "Dirang", state: "Arunachal Pradesh" },
  { name: "Sela Pass", state: "Arunachal Pradesh" },
  { name: "Bum La Pass", state: "Arunachal Pradesh", aliases: ["Bumla", "Bum La"] },
  { name: "Bhalukpong", state: "Arunachal Pradesh" },
  { name: "Shergaon", state: "Arunachal Pradesh" },
  { name: "Rupa", state: "Arunachal Pradesh" },
  { name: "Seppa", state: "Arunachal Pradesh" },
  { name: "Pasighat", state: "Arunachal Pradesh" },
  { name: "Namdapha", state: "Arunachal Pradesh" },
  { name: "Mechuka", state: "Arunachal Pradesh", aliases: ["Menchukha"] },
  { name: "Aalo", state: "Arunachal Pradesh", aliases: ["Along"] },
  { name: "Daporijo", state: "Arunachal Pradesh" },
  { name: "Yingkiong", state: "Arunachal Pradesh" },
  { name: "Roing", state: "Arunachal Pradesh" },
  { name: "Mayudia", state: "Arunachal Pradesh", aliases: ["Mayodia"] },
  { name: "Anini", state: "Arunachal Pradesh" },
  { name: "Tezu", state: "Arunachal Pradesh" },
  { name: "Parshuram Kund", state: "Arunachal Pradesh" },
  { name: "Namsai", state: "Arunachal Pradesh" },
  { name: "Miao", state: "Arunachal Pradesh" },
  { name: "Changlang", state: "Arunachal Pradesh" },
  { name: "Khonsa", state: "Arunachal Pradesh" },
  // Meghalaya
  { name: "Shillong", state: "Meghalaya" },
  { name: "Cherrapunji", state: "Meghalaya", aliases: ["Sohra", "Cherrapunjee"] },
  { name: "Dawki", state: "Meghalaya" },
  { name: "Shnongpdeng", state: "Meghalaya" },
  { name: "Mawlynnong", state: "Meghalaya" },
  { name: "Nongjrong", state: "Meghalaya" },
  { name: "Wari Chora", state: "Meghalaya", aliases: ["Warichora"] },
  { name: "Mawsynram", state: "Meghalaya" },
  { name: "Nongriat", state: "Meghalaya" },
  { name: "Laitlum", state: "Meghalaya" },
  { name: "Mawphlang", state: "Meghalaya" },
  { name: "Umiam Lake", state: "Meghalaya", aliases: ["Umiam", "Barapani"] },
  { name: "Nongpoh", state: "Meghalaya" },
  { name: "Jowai", state: "Meghalaya" },
  { name: "Nartiang", state: "Meghalaya" },
  { name: "Krang Suri Falls", state: "Meghalaya", aliases: ["Krangsuri"] },
  { name: "Khliehriat", state: "Meghalaya" },
  { name: "Mairang", state: "Meghalaya" },
  { name: "Nongstoin", state: "Meghalaya" },
  { name: "Tura", state: "Meghalaya" },
  { name: "Williamnagar", state: "Meghalaya" },
  { name: "Baghmara", state: "Meghalaya" },
  { name: "Siju", state: "Meghalaya" },
  { name: "Balpakram National Park", state: "Meghalaya", aliases: ["Balpakram"] },
  // Sikkim
  { name: "Gangtok", state: "Sikkim" },
  { name: "Rumtek", state: "Sikkim" },
  { name: "Tsomgo Lake", state: "Sikkim", aliases: ["Tsomgo", "Changu Lake"] },
  { name: "Nathu La", state: "Sikkim" },
  { name: "Zuluk", state: "Sikkim" },
  { name: "Aritar", state: "Sikkim" },
  { name: "Rangpo", state: "Sikkim" },
  { name: "Singtam", state: "Sikkim" },
  { name: "Pelling", state: "Sikkim" },
  { name: "Gyalshing", state: "Sikkim", aliases: ["Geyzing"] },
  { name: "Yuksom", state: "Sikkim" },
  { name: "Rinchenpong", state: "Sikkim" },
  { name: "Kaluk", state: "Sikkim" },
  { name: "Uttarey", state: "Sikkim" },
  { name: "Soreng", state: "Sikkim" },
  { name: "Namchi", state: "Sikkim" },
  { name: "Ravangla", state: "Sikkim" },
  { name: "Temi", state: "Sikkim" },
  { name: "Borong", state: "Sikkim" },
  { name: "Jorethang", state: "Sikkim" },
  { name: "Mangan", state: "Sikkim" },
  { name: "Dzongu", state: "Sikkim" },
  { name: "Lachung", state: "Sikkim" },
  { name: "Yumthang Valley", state: "Sikkim", aliases: ["Yumthang"] },
  { name: "Lachen", state: "Sikkim" },
  { name: "Gurudongmar Lake", state: "Sikkim", aliases: ["Gurudongmar"] },
  // Nagaland
  { name: "Kohima", state: "Nagaland" },
  { name: "Kisama", state: "Nagaland" },
  { name: "Khonoma", state: "Nagaland" },
  { name: "Touphema", state: "Nagaland" },
  { name: "Dzükou Valley", state: "Nagaland", aliases: ["Dzukou Valley", "Dzukou"] },
  { name: "Dimapur", state: "Nagaland" },
  { name: "Chumoukedima", state: "Nagaland" },
  { name: "Peren", state: "Nagaland" },
  { name: "Benreu", state: "Nagaland" },
  { name: "Mokokchung", state: "Nagaland" },
  { name: "Wokha", state: "Nagaland" },
  { name: "Zunheboto", state: "Nagaland" },
  { name: "Phek", state: "Nagaland" },
  { name: "Pfutsero", state: "Nagaland" },
  { name: "Tuensang", state: "Nagaland" },
  { name: "Kiphire", state: "Nagaland" },
  { name: "Longleng", state: "Nagaland" },
  { name: "Mon", state: "Nagaland" },
  { name: "Longwa", state: "Nagaland" },
  // Manipur
  { name: "Imphal", state: "Manipur" },
  { name: "Andro", state: "Manipur" },
  { name: "Loktak Lake", state: "Manipur", aliases: ["Loktak"] },
  { name: "Keibul Lamjao National Park", state: "Manipur", aliases: ["Keibul Lamjao"] },
  { name: "Moirang", state: "Manipur" },
  { name: "Sendra", state: "Manipur" },
  { name: "Bishnupur", state: "Manipur" },
  { name: "Thoubal", state: "Manipur" },
  { name: "Kakching", state: "Manipur" },
  { name: "Churachandpur", state: "Manipur" },
  { name: "Chandel", state: "Manipur" },
  { name: "Moreh", state: "Manipur" },
  { name: "Ukhrul", state: "Manipur" },
  { name: "Shirui", state: "Manipur" },
  { name: "Senapati", state: "Manipur" },
  { name: "Kangpokpi", state: "Manipur" },
  { name: "Tamenglong", state: "Manipur" },
  { name: "Jiribam", state: "Manipur" },
  // Mizoram
  { name: "Aizawl", state: "Mizoram" },
  { name: "Reiek", state: "Mizoram" },
  { name: "Hmuifang", state: "Mizoram" },
  { name: "Kolasib", state: "Mizoram" },
  { name: "Vairengte", state: "Mizoram" },
  { name: "Mamit", state: "Mizoram" },
  { name: "Dampa Tiger Reserve", state: "Mizoram", aliases: ["Dampa"] },
  { name: "Serchhip", state: "Mizoram" },
  { name: "Thenzawl", state: "Mizoram" },
  { name: "Vantawng Falls", state: "Mizoram", aliases: ["Vantawng"] },
  { name: "Tamdil Lake", state: "Mizoram", aliases: ["Tamdil"] },
  { name: "Champhai", state: "Mizoram" },
  { name: "Murlen National Park", state: "Mizoram", aliases: ["Murlen"] },
  { name: "Zokhawthar", state: "Mizoram" },
  { name: "Khawzawl", state: "Mizoram" },
  { name: "Saitual", state: "Mizoram" },
  { name: "Lunglei", state: "Mizoram" },
  { name: "Hnahthial", state: "Mizoram" },
  { name: "Lawngtlai", state: "Mizoram" },
  { name: "Phawngpui", state: "Mizoram", aliases: ["Blue Mountain"] },
  { name: "Siaha", state: "Mizoram", aliases: ["Saiha"] },
  { name: "Palak Dil", state: "Mizoram", aliases: ["Palak Lake"] },
  // Tripura
  { name: "Agartala", state: "Tripura" },
  { name: "Sepahijala Wildlife Sanctuary", state: "Tripura", aliases: ["Sepahijala"] },
  { name: "Kamalasagar", state: "Tripura" },
  { name: "Melaghar", state: "Tripura" },
  { name: "Neermahal", state: "Tripura" },
  { name: "Rudrasagar Lake", state: "Tripura", aliases: ["Rudrasagar"] },
  { name: "Matabari", state: "Tripura" },
  { name: "Chabimura", state: "Tripura" },
  { name: "Pilak", state: "Tripura" },
  { name: "Belonia", state: "Tripura" },
  { name: "Trishna Wildlife Sanctuary", state: "Tripura", aliases: ["Trishna"] },
  { name: "Dumboor Lake", state: "Tripura", aliases: ["Dumbur"] },
  { name: "Ambassa", state: "Tripura" },
  { name: "Teliamura", state: "Tripura" },
  { name: "Khowai", state: "Tripura" },
  { name: "Unakoti", state: "Tripura" },
  { name: "Kailashahar", state: "Tripura" },
  { name: "Dharmanagar", state: "Tripura" },
  { name: "Jampui Hills", state: "Tripura", aliases: ["Jampui"] },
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
