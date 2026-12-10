/**
 * Travel Explorer journey helpers: validation shared by the homepage search
 * and the Explorer top bar, and the /explore URL format.
 */
import { isPlannerState, resolveNortheastDestination, type ResolvedDestination } from "@/lib/places/northeast";

export const EXPLORER_SECTIONS = ["transport", "hotels", "experiences", "trips"] as const;
export type ExplorerSection = (typeof EXPLORER_SECTIONS)[number];
export const DEFAULT_SECTION: ExplorerSection = "transport";

export const MAX_PLACE_LENGTH = 80;

export function parseSection(v: string | null | undefined): ExplorerSection {
  return (EXPLORER_SECTIONS as readonly string[]).includes(v ?? "") ? (v as ExplorerSection) : DEFAULT_SECTION;
}

export type JourneyCheck =
  | { ok: true; origin: string; destination: ResolvedDestination }
  | { ok: false; error: string };

/** Validates a free-text origin and a Northeast destination the planner supports. */
export function validateJourney(from: string, to: string): JourneyCheck {
  const origin = from.trim().slice(0, MAX_PLACE_LENGTH);
  const dest = to.trim().slice(0, MAX_PLACE_LENGTH);
  if (!origin) return { ok: false, error: "Enter where you're starting from." };
  if (!dest) return { ok: false, error: "Enter a destination in Northeast India." };
  const resolved = resolveNortheastDestination(dest);
  if (!resolved) {
    return { ok: false, error: "Choose a destination in Northeast India — try a town like Tawang or a state like Meghalaya." };
  }
  if (!isPlannerState(resolved.state)) {
    return { ok: false, error: `${resolved.state} trips are coming soon — try another Northeast state for now.` };
  }
  return { ok: true, origin, destination: resolved };
}

export function exploreUrl(from: string, to: string, section: ExplorerSection = DEFAULT_SECTION): string {
  const params = new URLSearchParams({ from, to });
  if (section !== DEFAULT_SECTION) params.set("section", section);
  return `/explore?${params.toString()}`;
}

/** Great-circle distance in km. A geometric fact only — never a road, rail or flight distance. */
export function straightLineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
