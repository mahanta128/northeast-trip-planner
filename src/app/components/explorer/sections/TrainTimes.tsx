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
const shortDay = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const runsShort = (d: string[]) => (d.length === 7 ? "Daily" : d.length ? d.map((x) => DAY_NAMES[x] ?? x).join(" ") : null);

/** Short form of a permit name for the ticket stamp: "Inner Line Permit (ILP)" → "ILP". */
const permitShort = (name: string) => name.match(/\(([^)]+)\)/)?.[1] ?? name;

/**
 * One direct train, drawn as a ticket: the journey on the left, the
 * cheapest fare on a perforated stub on the right (below, on phones).
 * Only RailCore timetable data and our permit guide are shown; no seats.
 */
function TrainCard({ t, date, state, permit }: { t: TrainOption; date: string; state: string; permit?: string }) {
  const cheapest = t.fares[0];
  const otherFares = t.fares.slice(1);
  return (
    <li className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_0_rgba(32,33,36,0.04)] @xl:flex-row">
      <div className="min-w-0 flex-1 px-5 py-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
          Train {t.number} · {t.name}
        </p>

        <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-end gap-3">
          <div>
            <p className="text-[1.9rem] font-bold leading-none tracking-[-0.03em] text-ink">{t.from.code}</p>
            <p className="mt-1.5 text-[12.5px] text-ink-muted">{t.from.name}</p>
            <p className="font-mono text-[14px] font-medium text-ink">{t.departureTime}</p>
          </div>

          <div className="pb-6 text-center" aria-hidden="true">
            <p className="font-mono text-[11px] text-ink-muted">{duration(t.durationMin)}</p>
            <div className="relative mt-1.5 h-px border-t border-dashed border-[#B8C4B4]">
              <span className="absolute -left-0.5 -top-[3.5px] h-1.5 w-1.5 rounded-full bg-brand" />
              <TrainFront size={14} className="absolute left-1/2 -top-[7px] -translate-x-1/2 bg-surface px-0.5 text-brand" />
              <span className="absolute -right-0.5 -top-[3.5px] h-1.5 w-1.5 rounded-full border border-brand bg-surface" />
            </div>
          </div>

          <div className="text-right">
            <p className="text-[1.9rem] font-bold leading-none tracking-[-0.03em] text-ink">{t.to.code}</p>
            <p className="mt-1.5 text-[12.5px] text-ink-muted">{t.to.name}</p>
            <p className="font-mono text-[14px] font-medium text-ink">
              {t.arrivalTime}
              {t.arrivalDayOffset > 0 && <sup className="ml-0.5 text-[10px] text-brand">+{t.arrivalDayOffset}</sup>}
            </p>
          </div>
        </div>
        <p className="sr-only">
          Departs {t.from.name} at {t.departureTime}, arrives {t.to.name} at {t.arrivalTime}
          {t.arrivalDayOffset > 0 ? `, ${t.arrivalDayOffset} day${t.arrivalDayOffset > 1 ? "s" : ""} later` : ""}. Journey time {duration(t.durationMin)}.
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3">
          <div>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Date</dt>
            <dd className="text-[13px] text-ink">{shortDay(date)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Runs</dt>
            <dd className="text-[13px] text-ink">{runsShort(t.runningDays) ?? "—"}</dd>
          </div>
          {otherFares.length > 0 ? (
            <div className="col-span-2">
              <dt className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Other classes</dt>
              <dd className="text-[13px] text-ink">{otherFares.map((f) => `${f.classCode} ${inr(f.fare)}`).join(" · ")}</dd>
            </div>
          ) : !cheapest && t.classes.length > 0 ? (
            <div className="col-span-2">
              <dt className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Classes</dt>
              <dd className="text-[13px] text-ink">{t.classes.join(" · ")}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      {/* Perforated stub. The two notches are cut into the ticket's edge. */}
      <div className="relative flex shrink-0 flex-row items-center justify-between gap-4 border-t border-dashed border-[#C9D3C5] bg-surface-alt px-5 py-4 @xl:w-[168px] @xl:flex-col @xl:items-start @xl:justify-center @xl:border-l @xl:border-t-0">
        <span aria-hidden="true" className="absolute -left-2 -top-2 h-4 w-4 rounded-full border border-line bg-workspace" />
        <span aria-hidden="true" className="absolute -right-2 -top-2 h-4 w-4 rounded-full border border-line bg-workspace @xl:-bottom-2 @xl:-left-2 @xl:right-auto @xl:top-auto" />
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">{cheapest ? "From" : "Fare"}</p>
          {cheapest ? (
            <>
              <p className="text-[1.45rem] font-bold leading-tight tracking-[-0.02em] text-ink">{inr(cheapest.fare)}</p>
              <p className="text-[12px] text-ink-muted">{CLASS_NAMES[cheapest.classCode] ?? cheapest.classCode}</p>
            </>
          ) : (
            <p className="text-[13px] text-ink-muted">Not listed</p>
          )}
        </div>
        {permit && (
          <p
            className="-rotate-6 rounded-md border-2 border-[#A65A2A]/70 px-2 py-1 text-center font-mono text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-[#A65A2A] @xl:mt-3"
            title={`${permit} needed for ${state}`}
          >
            {permitShort(permit)} needed
            <span className="block text-[9px] font-medium tracking-[0.08em]">{state}</span>
          </p>
        )}
      </div>
    </li>
  );
}

/**
 * Direct trains from the journey's origin to railheads in or serving the
 * destination state (RailCore Developer API, via /api/trains). Timetables and
 * fares only: seat availability is left to IRCTC.
 */
export default function TrainTimes({ origin, destination, state, startDate, permit }: {
  origin: string; destination: string; state: string; startDate?: string;
  /** Name of the permit the destination needs (from Rhinotrek's permit guide), if any; shown as a stamp on each ticket. */
  permit?: string;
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
                <ul className="@container space-y-3">
                  {trains.map((t) => <TrainCard key={`${t.number}-${t.from.code}`} t={t} date={date} state={state} permit={permit} />)}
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
