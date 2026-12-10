import { resolveNortheastDestination } from "../places/northeast";
import { PILOT_DESTINATIONS, RESEARCH_CONFIG } from "./config";
import type { CoverageCheck } from "./types";

/**
 * Validates the destination and its research coverage. Other states get a
 * clear message — research never silently substitutes Meghalaya results.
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
  if (resolved.state !== "Meghalaya") {
    return {
      status: "state_not_covered", destination: resolved.name, state: resolved.state,
      message: `Experience research doesn't cover ${resolved.state} yet. Meghalaya is the first pilot state.`,
    };
  }
  if (!PILOT_DESTINATIONS[resolved.name]) {
    return {
      status: "not_in_pilot", destination: resolved.name, state: resolved.state,
      message: `${resolved.name} isn't in the research pilot yet. It currently covers Shillong, Sohra, Dawki, Nongjrong, Mawlynnong and Wari Chora.`,
    };
  }
  return { status: "pilot", destination: resolved.name, state: resolved.state, message: "Covered by the Meghalaya research pilot." };
}
