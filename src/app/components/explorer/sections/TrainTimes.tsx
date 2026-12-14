"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, TrainFront } from "lucide-react";
import type { TrainOption, TrainsResult } from "@/lib/trains/railcore";
import { Notice, SubHeading } from "./SectionShell";

type State = { status: "loading" } | { status: "error"; message: string } | TrainsResult;

const IRCTC = "https://www.irctc.co.in/nget/train-search";
const CLASS_NAMES: Record<string, string> = {
  "1A": "AC First", "2A": "AC 2-tier", "3A": "AC 3-tier", "3E": "AC 3-economy", SL: "Sleeper",
  CC: "AC Chair Car", EC: "Executive Chair", EA: "Anubhuti", FC: "First Class", "2S": "Second Sitting",
};
const DAY_NAMES: Record<string, string> = { MON: "Mon", TUE: "Tue", WED: "Wed", THU: "Thu", FRI: "Fri", SAT: "Sat", SUN: "Sun" };

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const day = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const duration = (min: number) => `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}`;
const runs = (d: string[]) => (d.length === 7 ? "Daily" : d.length ? `Runs ${d.map((x) => DAY_NAMES[x] ?? x).join(", ")}` : null);

function TrainCard({ t }: { t: TrainOption }) {
  const cheapest = t.fares[0];
  return (
    <li className="rounded-2xl border border-line bg-surface px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14.5px] font-semibold text-ink">
          {t.name} <span className="font-normal text-ink-muted">· {t.number}</span>
        </p>
        {cheapest && (
          <p className="shrink-0 text-[13px] text-ink-muted">
            from <span className="text-[15px] font-semibold text-ink">{inr(cheapest.fare)}</span>
          </p>
        )}
      </div>
      <p className="mt-0.5 text-[13px] text-ink-muted">
        {t.from.name} ({t.from.code}) {t.departureTime} → {t.to.name} ({t.to.code}) {t.arrivalTime}
        {t.arrivalDayOffset > 0 ? ` (+${t.arrivalDayOffset} day${t.arrivalDayOffset > 1 ? "s" : ""})` : ""}
      </p>
      <p className="mt-0.5 text-[13px] text-ink-muted">{[duration(t.durationMin), runs(t.runningDays)].filter(Boolean).join(" · ")}</p>
      {t.fares.length > 0 ? (
        <p className="mt-1 text-[12.5px] text-ink-muted">
          {t.fares.map((f) => `${CLASS_NAMES[f.classCode] ?? f.classCode} ${inr(f.fare)}`).join(" · ")}
        </p>
      ) : t.classes.length > 0 ? (
        <p className="mt-1 text-[12.5px] text-ink-muted">Classes: {t.classes.map((c) => CLASS_NAMES[c] ?? c).join(", ")}</p>
      ) : null}
    </li>
  );
}

/**
 * Direct trains from the journey's origin to railheads in or serving the
 * destination state (RailCore Developer API, via /api/trains). Timetables and
 * fares only: seat availability is left to IRCTC.
 */
export default function TrainTimes({ origin, destination, state, startDate }: {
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
    fetch(`/api/trains?${query}`, { signal: ctrl.signal })
      .then(async (r) => {
        const body = (await r.json()) as TrainsResult | { status: string; message?: string };
        if (body.status === "ok" || body.status === "no_origin_station" || body.status === "unavailable") setData(body as TrainsResult);
        else setData({ status: "error", message: ("message" in body && body.message) || "Train timetables aren't available right now." });
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name !== "AbortError") setData({ status: "error", message: "Train timetables aren't available right now." });
      });
    return () => ctrl.abort();
  }, [query]);

  return (
    <section aria-labelledby="train-times-heading">
      <SubHeading id="train-times-heading">Trains</SubHeading>

      {data.status === "loading" && (
        <p className="flex items-center gap-2 text-[13.5px] text-ink-muted" role="status">
          <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Checking train timetables…
        </p>
      )}

      {(data.status === "error" || data.status === "unavailable" || data.status === "no_origin_station") && (
        <Notice title="No trains to show" icon={<TrainFront size={17} aria-hidden="true" />}>{data.message}</Notice>
      )}

      {data.status === "ok" && (
        <>
          <p className="-mt-1 mb-3 text-[13px] leading-relaxed text-ink-muted">
            Direct trains from {data.origin.name} ({data.origin.code}) to railheads in or serving {state}, for{" "}
            {day(data.date)}{data.isTripDate ? ", your trip's start date" : " (a sample date; add trip dates to check yours)"}.
            Fares are for the General quota. Seats aren&apos;t shown: check availability on IRCTC before you plan around a train.
          </p>

          {data.stations.length === 0 ? (
            <Notice title="No direct trains found" icon={<TrainFront size={17} aria-hidden="true" />}>
              {data.noTrains.length > 0
                ? <>We found no direct train from {data.origin.name} to {data.noTrains.map((s) => s.name).join(" or ")} on that date
                    {data.searchedDays > 0 ? ` or within ${data.searchedDays} days of it` : ""}. You may need to change trains on the way.</>
                : <>{data.origin.name} is already the main railhead for {state}, so the rest of the journey is by road.</>}
            </Notice>
          ) : (
            data.stations.map(({ station, trains, date }) => (
              <div key={station.code} className="mt-3 first:mt-0">
                <p className="mb-1.5 text-[12.5px] font-medium uppercase tracking-wide text-ink-muted">
                  To {station.name} ({station.code}){station.state !== state ? `, ${station.state}` : ""}
                </p>
                {date !== data.date && (
                  <p className="mb-2 rounded-xl bg-sage/60 px-3 py-2 text-[13px] text-ink">
                    No direct train on {day(data.date)}. Closest date with direct trains:{" "}
                    <strong className="font-semibold">{day(date)}</strong>{date < data.date ? " (earlier)" : ""}.
                  </p>
                )}
                <ul className="space-y-2">
                  {trains.map((t) => <TrainCard key={`${t.number}-${t.from.code}`} t={t} />)}
                </ul>
              </div>
            ))
          )}

          {data.noTrains.length > 0 && data.stations.length > 0 && (
            <p className="mt-2 text-[12.5px] text-ink-muted">No direct trains to {data.noTrains.map((s) => s.name).join(", ")} on that date.</p>
          )}
          <p className="mt-2 flex flex-wrap items-center gap-x-1 text-[12px] text-ink-muted">
            Timetable data from RailCore; not affiliated with Indian Railways. Timings can change.
            <a
              href={IRCTC}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-brand underline-offset-2 hover:underline"
            >
              Check seats on IRCTC<ExternalLink size={12} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
            </a>
          </p>
        </>
      )}
    </section>
  );
}
