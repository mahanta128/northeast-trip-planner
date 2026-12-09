/**
 * The trip-generation request shared by the /plan page (server) and the
 * trip generator (client). Origin and destination come from the homepage
 * search; the rest start as stated defaults the traveller can adjust.
 */

export type BudgetKey = "Budget" | "Comfortable" | "Premium";

export const BUDGET_KEYS: BudgetKey[] = ["Budget", "Comfortable", "Premium"];

export interface TripRequest {
  origin: string;
  /** Planner state, e.g. "Arunachal Pradesh". */
  destination: string;
  /** The specific place searched for, e.g. "Tawang" (equal to destination when a state was searched). */
  place: string;
  days: number;
  travelers: number;
  budget: BudgetKey;
  /** yyyy-MM-dd; undefined = flexible dates. */
  startDate?: string;
}

/** Defaults used when the traveller hasn't chosen yet — always shown on the results page. */
export const TRIP_DEFAULTS = {
  days: 5,
  travelers: 2,
  budget: "Comfortable" as BudgetKey,
  /** Flexible dates assume travel about three weeks from today (drives season/permit context). */
  flexibleLeadDays: 21,
};
