"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Loader2, Plane } from "lucide-react";
import type { FlightFaresResult } from "@/lib/flights/travelpayouts";
import { Notice, SubHeading } from "./SectionShell";

type State = { status: "loading" } | { status: "error"; message: string } | FlightFaresResult;

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const day = (ymd: string, withYear = true) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
const monthLabel = (ym: string) => new Date(`${ym}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const duration = (min: number) => `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}`;

/**
 * Recent one-way fares from the journey's origin to airports in or serving
 * the destination state (Travelpayouts / Aviasales Data API, via /api/flights).
 */
export default function FlightFares({ origin, destination, state, startDate }: {
  origin: string; destination: string; state: string; startDate?: string;
}) {
  const params = new URLSearchParams({ from: origin, to: destination });
  if (startDate) params.set("start", startDate);
  const query = params.toString();
  // Each result is kept with the search it answers, so a new search shows "loading" without resetting state.
  const [loaded, setLoaded] = useState<{ query: string; data: State } | null>(null);
  const data: State = loaded?.query === query ? loaded.data : { status: "loading" };

  useEffect(() => {
    const ctrl = new AbortController();
    const setData = (d: State) => setLoaded({ query, data: d });
    fetch(`/api/flights?${query}`, { signal: ctrl.signal })
      .then(async (r) => {
        const body = (await r.json()) as FlightFaresResult | { status: string; message?: string };
        if (body.status === "ok" || body.status === "no_origin_airport" || body.status === "unavailable") setData(body as FlightFaresResult);
        else setData({ status: "error", message: ("message" in body && body.message) || "Flight fares aren't available right now." });
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name !== "AbortError") setData({ status: "error", message: "Flight fares aren't available right now." });
      });
    return () => ctrl.abort();
  }, [query]);

  return (
    <section aria-labelledby="flight-fares-heading">
      <SubHeading id="flight-fares-heading">Flight fares</SubHeading>

      {data.status === "loading" && (
        <p className="flex items-center gap-2 text-[13.5px] text-ink-muted" role="status">
          <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Checking recent fares…
        </p>
      )}

      {(data.status === "error" || data.status === "unavailable" || data.status === "no_origin_airport") && (
        <Notice title="No fares to show" icon={<Plane size={17} aria-hidden="true" />}>{data.message}</Notice>
      )}

      {data.status === "ok" && (
        <>
          <p className="-mt-1 mb-3 text-[13px] leading-relaxed text-ink-muted">
            Lowest one-way fares from {data.origin.name} ({data.origin.code}) to airports in or serving {state}
            {data.month ? ` in ${monthLabel(data.month)}` : " on upcoming dates"}, as found in recent Aviasales searches.
            Fares and seats change quickly, so check the price before you book.
          </p>

          {data.fares.length === 0 ? (
            <Notice title="No recent fares found" icon={<Plane size={17} aria-hidden="true" />}>
              Aviasales has no recent fares from {data.origin.name} to these airports{data.month ? ` in ${monthLabel(data.month)}` : ""}.
              Check airline websites directly.
            </Notice>
          ) : (
            <ul className="space-y-2">
              {data.fares.map((f) => (
                <li key={f.airport.code} className="rounded-2xl border border-line bg-surface px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[14.5px] font-semibold text-ink">
                      {f.airport.city} <span className="font-normal text-ink-muted">· {f.airport.code}</span>
                    </p>
                    <p className="shrink-0 text-[15px] font-semibold text-ink">{inr(f.price)}</p>
                  </div>
                  <p className="mt-0.5 text-[13px] text-ink-muted">
                    {[
                      `${day(f.departureDate)}, ${f.departureTime}`,
                      f.airline || null,
                      f.stops === 0 ? "Non-stop" : `${f.stops} stop${f.stops > 1 ? "s" : ""}`,
                      f.durationMin ? duration(f.durationMin) : null,
                    ].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px]">
                    <span className="text-ink-muted">{f.foundOn ? `Fare found ${day(f.foundOn)}` : "Date found not shown"}</span>
                    <a
                      href={f.link}
                      target="_blank"
                      rel="sponsored noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-brand underline-offset-2 hover:underline"
                    >
                      Check on Aviasales<ExternalLink size={12} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {data.noFares.length > 0 && data.fares.length > 0 && (
            <p className="mt-2 text-[12.5px] text-ink-muted">
              No recent fares to {data.noFares.map((a) => a.city).join(", ")}.
            </p>
          )}
          <p className="mt-2 text-[12px] text-ink-muted">
            Fare data from Travelpayouts (Aviasales). Links to Aviasales may be affiliate links.{" "}
            <Link href="/privacy#affiliate-disclosure" className="underline underline-offset-2 hover:text-ink">Affiliate disclosure</Link>
          </p>
        </>
      )}
    </section>
  );
}
