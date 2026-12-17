"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TrainsResult } from "@/lib/trains/railcore";
import type { FlightsResult, ReturnFlightsResult } from "@/lib/serpapi/flights";
import type { HotelsResult } from "@/lib/serpapi/hotels";
import type { SightsResult } from "@/lib/serpapi/places";

/*
 * Explorer data hooks.
 * - Trains (Transport): /api/trains (RailCore), loaded with the section.
 * - Flights (Transport) and Hotels: /api/flights and /api/hotels (SerpApi),
 *   only when the user presses Search; return flights only when asked.
 * - Places (Experiences): /api/sights (SerpApi Google Maps), when the section opens.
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

export function useTrainTimes(origin: string, destination: string, startDate?: string) {
  return useJourneyFetch<TrainsResult>(
    "/api/trains", ["ok", "no_origin_station", "unavailable"], "Train timetables aren't available right now.", origin, destination, startDate,
  );
}

export function useSights(origin: string, destination: string) {
  return useJourneyFetch<SightsResult>("/api/sights", ["ok", "unavailable", "limit"], "Places aren't available right now.", origin, destination);
}

type Searchable<T> = { status: "idle" } | Loadable<T>;

/**
 * A search that runs only when `run` is called (never on mount). A new run
 * aborts the previous one; the result is kept until the next run.
 */
export function useOnDemand<T>(fallbackError: string) {
  const [state, setState] = useState<Searchable<T>>({ status: "idle" });
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => () => ctrl.current?.abort(), []);

  const run = useCallback((url: string) => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setState({ status: "loading" });
    fetch(url, { signal: c.signal })
      .then(async (r) => setState((await r.json()) as T))
      .catch((e: unknown) => {
        if ((e as { name?: string }).name !== "AbortError") setState({ status: "error", message: fallbackError });
      });
  }, [fallbackError]);

  const reset = useCallback(() => { ctrl.current?.abort(); setState({ status: "idle" }); }, []);
  return { state, run, reset };
}

export const useFlightSearch = () => useOnDemand<FlightsResult>("Flights aren't available right now.");
export const useReturnFlights = () => useOnDemand<ReturnFlightsResult>("Return flights aren't available right now.");
export const useHotelSearch = () => useOnDemand<HotelsResult>("Hotels aren't available right now.");
