import { redirect } from "next/navigation";

type Params = { [key: string]: string | string[] | undefined };

/**
 * /plan is superseded by the Travel Explorer. Redirect existing links
 * (/plan?from=…&to=…[&days&travellers&budget&start]) to its Trips section,
 * keeping their parameters.
 */
export default async function PlanPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const out = new URLSearchParams();
  for (const key of ["from", "to", "days", "travellers", "budget", "start"]) {
    const v = params[key];
    const s = (Array.isArray(v) ? v[0] : v)?.trim();
    if (s) out.set(key, s.slice(0, 80));
  }
  if (!out.get("from") || !out.get("to")) redirect("/plan-a-trip");
  out.set("section", "trips");
  redirect(`/explore?${out.toString()}`);
}
