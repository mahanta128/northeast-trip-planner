import { resolveNortheastDestination } from "../places/northeast";
import { RESEARCH_CONFIG } from "./config";
import type { CoverageCheck } from "./types";

/**
 * Validates the destination for experience research. Every destination in the
 * Northeast catalogue, and each of the eight states, is covered. Anything else
 * gets a clear message — research never silently substitutes another place.
 */
export function checkCoverage(destination: unknown, state?: unknown): CoverageCheck {
  if (typeof destination !== "string" || !destination.trim() || destination.length > RESEARCH_CONFIG.maxInputLength) {
    return { status: "unknown_destination", destination: null, state: null, message: "Choose a destination in Northeast India." };
  }
  const resolved = resolveNortheastDestination(destination);
  if (!resolved) {
    return { status: "unknown_destination", destination: null, state: null, message: `“${destination.trim()}” isn't a Northeast India destination we know.` };
  }
  if (typeof state === "string" && state.trim() && state.trim() !== resolved.state) {
    return { status: "unknown_destination", destination: resolved.name, state: resolved.state, message: `${resolved.name} is in ${resolved.state}, not ${state.trim()}.` };
  }
  return { status: "covered", destination: resolved.name, state: resolved.state, message: `Experience research covers ${resolved.name === resolved.state ? resolved.state : `${resolved.name}, ${resolved.state}`}.` };
}
