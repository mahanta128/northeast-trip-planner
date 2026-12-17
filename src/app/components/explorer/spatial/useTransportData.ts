"use client";

import { useEffect, useState } from "react";
import type { FlightFaresResult } from "@/lib/flights/travelpayouts";
import type { TrainsResult } from "@/lib/trains/railcore";

/*
 * Flight and train data for the Transport section: the same requests, to the
 * same routes, with the same handling as the earlier FlightFares and
 * TrainTimes components: /api/flights (Travelpayouts / Aviasales) and
 * /api/trains (RailCore).
 */

export type Loadable<T> = { status: "loading" } | { status: "error"; message: string } | T;

function useJourneyFetch<T extends { status: string }>(
  path: string, okStatuses: string[], fallbackError: string, origin: string, destination: string, startDate?: string,
): Loadable<T> {
  const params = new URLSearchParams({ from: origin, to: destination });
  if (startDate) params.set("start", startDate);
  const query = params.toString();
  // Each result is kept with the search it answers, so a new search shows "loading" without resetting state.
  const [loaded, setLoaded] = useState<{ query: string; data: Loadable<T> } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const setData = (d: Loadable<T>) => setLoaded({ query, data: d });
    fetch(`${path}?${query}`, { signal: ctrl.signal })
      .then(async (r) => {
        const body = (await r.json()) as T | { status: string; message?: string };
        if (okStatuses.includes(body.status)) setData(body as T);
        else setData({ status: "error", message: ("message" in body && body.message) || fallbackError });
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name !== "AbortError") setData({ status: "error", message: fallbackError });
      });
    return () => ctrl.abort();
    // okStatuses and fallbackError are constants at each call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, query]);

  return loaded?.query === query ? loaded.data : { status: "loading" };
}

export function useFlightFares(origin: string, destination: string, startDate?: string) {
  return useJourneyFetch<FlightFaresResult>(
    "/api/flights", ["ok", "no_origin_airport", "unavailable"], "Flight fares aren't available right now.", origin, destination, startDate,
  );
}

export function useTrainTimes(origin: string, destination: string, startDate?: string) {
  return useJourneyFetch<TrainsResult>(
    "/api/trains", ["ok", "no_origin_station", "unavailable"], "Train timetables aren't available right now.", origin, destination, startDate,
  );
}
