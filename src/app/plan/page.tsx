import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "../components/site/SiteHeader";
import TripPlannerForm from "../components/TripPlannerForm";
import { BUDGET_KEYS, TRIP_DEFAULTS, type BudgetKey, type TripRequest } from "@/lib/trip/request";
import { isPlannerState, resolveNortheastDestination } from "@/lib/places/northeast";

export const metadata: Metadata = {
  title: "Your trip — Rhinotrek",
};

type Params = { [key: string]: string | string[] | undefined };

function str(v: string | string[] | undefined, max = 80): string {
  const s = Array.isArray(v) ? v[0] : v;
  return (s ?? "").trim().slice(0, max);
}

function int(v: string | string[] | undefined, min: number, max: number, fallback: number): number {
  const n = parseInt(str(v), 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}

/**
 * /plan?from=…&to=… — creates the trip straight away from the homepage
 * search. Trip length, travellers, budget and dates use stated defaults
 * (adjustable on the results page, which writes them back to the URL as
 * days / travellers / budget / start).
 */
export default async function PlanPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const origin = str(params.from);
  const to = str(params.to);
  if (!origin || !to) redirect("/");

  const resolved = resolveNortheastDestination(to);
  const supported = resolved && isPlannerState(resolved.state);

  if (!resolved || !supported) {
    return (
      <div className="min-h-screen bg-surface text-ink">
        <SiteHeader />
        <main className="mx-auto max-w-md px-5 pt-20 pb-28 text-center">
          <h1 className="text-[1.5rem] font-bold">
            {resolved ? `${resolved.state} trips are coming soon` : "We couldn't find that destination"}
          </h1>
          <p className="mt-2 text-[15px] text-ink-muted">
            {resolved
              ? "Rhinotrek can plan trips in Assam, Arunachal Pradesh, Meghalaya, Sikkim, Nagaland, Manipur and Mizoram today."
              : `“${to}” isn't a Northeast India destination we know yet.`}
          </p>
          <Link href="/" className="mt-7 inline-flex rounded-full bg-brand px-6 py-3 text-[15px] font-semibold text-white hover:bg-brand-hover transition-colors">
            New search
          </Link>
        </main>
      </div>
    );
  }

  const start = str(params.start, 10);
  const budget = str(params.budget) as BudgetKey;
  const initialRequest: TripRequest = {
    origin,
    destination: resolved.state,
    place: resolved.name,
    days: int(params.days, 2, 14, TRIP_DEFAULTS.days),
    travelers: int(params.travellers, 1, 10, TRIP_DEFAULTS.travelers),
    budget: BUDGET_KEYS.includes(budget) ? budget : TRIP_DEFAULTS.budget,
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : undefined,
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <SiteHeader />
      <main>
        <TripPlannerForm initialRequest={initialRequest} />
      </main>
    </div>
  );
}
