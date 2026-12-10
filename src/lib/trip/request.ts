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

/** Reads optional trip preferences (days, travellers, budget, start) from URL params, falling back to defaults. */
export function parseTripPreferences(get: (key: string) => string | null | undefined): Pick<TripRequest, "days" | "travelers" | "budget" | "startDate"> {
  const int = (v: string | null | undefined, min: number, max: number, fallback: number) => {
    const n = parseInt(v ?? "", 10);
    return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
  };
  const budget = (get("budget") ?? "") as BudgetKey;
  const start = (get("start") ?? "").slice(0, 10);
  return {
    days: int(get("days"), 2, 14, TRIP_DEFAULTS.days),
    travelers: int(get("travellers"), 1, 10, TRIP_DEFAULTS.travelers),
    budget: BUDGET_KEYS.includes(budget) ? budget : TRIP_DEFAULTS.budget,
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : undefined,
  };
}
