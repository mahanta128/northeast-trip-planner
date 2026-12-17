"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight, Bus, Car, CarTaxiFront, ChevronDown, ExternalLink, FileCheck2, Info, Loader2, Plane, Ruler, Shuffle, TrainFront,
  type LucideIcon,
} from "lucide-react";
import type { FareOption } from "@/lib/flights/travelpayouts";
import type { TrainOption } from "@/lib/trains/railcore";
import { PERMIT_INFO } from "@/app/lib/tripData";
import { straightLineKm } from "@/lib/explorer/journey";
import { useExplorer } from "../ExplorerContext";
import { Notice } from "../sections/SectionShell";
import { useFlightFares, useTrainTimes } from "./useTransportData";
import styles from "./spatial.module.css";

/*
 * The Transport section in the Spatial Explorer design. Every
 * fact, caveat and disclosure in TransportSection, FlightFares and TrainTimes
 * is kept, with the same wording where it matters; only the presentation
 * changes. Nothing here is estimated or invented: values come from the
 * explorer state, the permit guide, /api/flights and /api/trains.
 */

const SERIF = "[font-family:var(--font-serif-display),Georgia,serif]";
const IRCTC = "https://www.irctc.co.in/nget/train-search";
const CLASS_NAMES: Record<string, string> = {
  "1A": "AC First", "2A": "AC 2-tier", "3A": "AC 3-tier", "3E": "AC 3-economy", SL: "Sleeper",
  CC: "AC Chair Car", EC: "Executive Chair", EA: "Anubhuti", FC: "First Class", "2S": "Second Sitting",
};
const DAY_NAMES: Record<string, string> = { MON: "Mon", TUE: "Tue", WED: "Wed", THU: "Thu", FRI: "Fri", SAT: "Sat", SUN: "Sun" };

const MODES: { name: string; icon: LucideIcon; text: string }[] = [
  { name: "Flights", icon: Plane, text: "Fly to an airport in the Northeast, then continue by road. Recent fares are shown above." },
  { name: "Trains", icon: TrainFront, text: "Long-distance trains run to railheads across the Northeast. Direct trains are shown above." },
  { name: "Bus and shared transport", icon: Bus, text: "Buses and shared vehicles link many towns. Departures vary locally, so confirm on the ground." },
  { name: "Private taxi", icon: CarTaxiFront, text: "A car with a driver gives you flexibility on hill roads and between sights." },
  { name: "Self-drive", icon: Car, text: "Possible on some routes. Plan for mountain driving, daylight hours and any permit rules." },
  { name: "Mixed transport", icon: Shuffle, text: "Most trips combine modes, for example a flight or train to a hub, then road travel." },
];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const dayFull = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const dayShort = (ymd: string, withYear = true) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
const shortDay = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const monthLabel = (ym: string) => new Date(`${ym}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const duration = (min: number) => `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}`;
const runsShort = (d: string[]) => (d.length === 7 ? "Daily" : d.length ? d.map((x) => DAY_NAMES[x] ?? x).join(" ") : null);
const permitShort = (name: string) => name.match(/\(([^)]+)\)/)?.[1] ?? name;
const stopsLabel = (n: number) => (n === 0 ? "Non-stop" : `${n} stop${n > 1 ? "s" : ""}`);

function Heading({ id, icon: Icon, children }: { id?: string; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mb-3 mt-10 flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.16em] text-ink-muted">
      {Icon && <Icon size={14} strokeWidth={2} className="text-brand" aria-hidden="true" />}
      {children}
    </h2>
  );
}

function Loading({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-[13.5px] text-ink-muted" role="status">
      <Loader2 size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> {children}
    </p>
  );
}

export default function SpatialTransport() {
  const { origin, destination, originCoords, destinationCoords, trip, setSection } = useExplorer();
  const permit = PERMIT_INFO[destination.state];
  const km = originCoords && destinationCoords ? Math.round(straightLineKm(originCoords, destinationCoords) / 10) * 10 : null;
  const place = destination.name === destination.state ? destination.name : `${destination.name}, ${destination.state}`;
  const legs = trip.status === "ready" ? trip.plan?.transport ?? [] : [];

  return (
    <div>
      {/* Editorial journey heading */}
      <header className={styles.reveal}>
        <p className="font-mono text-[11.5px] uppercase tracking-[0.16em] text-brand">Transport</p>
        <h1 className={`${SERIF} mt-2 text-[2.3rem] font-[630] leading-[1.04] tracking-[-0.03em] text-ink sm:text-[2.7rem]`}>
          {origin}
          <span className="mx-2.5 inline-block align-[0.08em] text-[0.62em] font-normal text-brand" aria-hidden="true">→</span>
          <span className="sr-only"> to </span>
          {destination.name}
        </h1>
        <p className="mt-2 text-[15px] text-ink-muted">
          {origin} to {place}
        </p>
      </header>

      {/* Route overview: compact, scannable tiles */}
      <Heading>Route overview</Heading>
      <dl className="grid grid-cols-1 gap-3 @container sm:grid-cols-2">
        <div className={`${styles.tile} ${styles.reveal} px-4 py-4`} style={{ "--i": 1 } as React.CSSProperties}>
          <dt className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-muted">
            <Ruler size={14} className="text-brand" aria-hidden="true" /> Distance
          </dt>
          {km != null ? (
            <dd className="mt-2">
              <span className={`${SERIF} text-[1.7rem] font-[630] leading-none tracking-[-0.02em] text-ink whitespace-nowrap`}>
                About {km.toLocaleString("en-IN")} km
              </span>
              <span className="mt-1.5 block text-[13px] leading-snug text-ink-muted">
                apart in a straight line. Travel distances by road, rail or air are longer.
              </span>
            </dd>
          ) : (
            <dd className="mt-2 text-[13.5px] leading-snug text-ink">
              We don&apos;t have map coordinates for {destinationCoords ? origin : place} yet, so we can&apos;t show the distance.
            </dd>
          )}
        </div>

        {permit && (
          <div className={`${styles.tile} ${styles.reveal} px-4 py-4`} style={{ "--i": 2 } as React.CSSProperties}>
            <dt className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-muted">
              <FileCheck2 size={14} className="text-brand" aria-hidden="true" /> Permits
            </dt>
            <dd className="mt-2">
              {permit.required && (
                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#F6E7DC] px-2.5 py-1 text-[12.5px] font-semibold text-[#8A4A20]">
                  {permit.name} required
                </span>
              )}
              <span className="block text-[13px] leading-snug text-ink">{permit.tip}</span>
              <span className="mt-1.5 block text-[11.5px] text-ink-muted">From Rhinotrek&apos;s permit guide</span>
            </dd>
          </div>
        )}

        <div className={`${styles.tile} ${styles.reveal} flex gap-3 bg-workspace px-4 py-4 sm:col-span-2`} style={{ "--i": 3 } as React.CSSProperties}>
          <dt className="sr-only">Not shown</dt>
          <dd className="flex gap-3">
            <Info size={17} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span>
              <span className="block text-[14px] font-semibold text-ink">Bus schedules and train seats aren&apos;t shown</span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-muted">
                Rhinotrek doesn&apos;t show bus schedules or train seat availability. Check IRCTC or local operators before you book.
              </span>
            </span>
          </dd>
        </div>
      </dl>

      <Flights origin={origin} destination={destination.name} state={destination.state} startDate={trip.request.startDate} />

      <Trains
        origin={origin}
        destination={destination.name}
        state={destination.state}
        startDate={trip.request.startDate}
        permit={permit?.required ? permit.name : undefined}
      />

      {legs.length > 0 && (
        <>
          <Heading>From your trip plan</Heading>
          <p className="-mt-1 mb-2.5 text-[12.5px] text-ink-muted">AI-estimated when your trip was created. Verify before booking.</p>
          <ol className="space-y-2">
            {legs.map((l, i) => (
              <li key={i} className={`${styles.tile} ${styles.reveal} px-4 py-3`} style={{ "--i": i } as React.CSSProperties}>
                <p className="text-[14.5px] font-medium text-ink">{l.leg}</p>
                <p className="mt-0.5 text-[13px] text-ink-muted">{[l.mode, l.duration, l.cost].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ol>
        </>
      )}

      <Heading>Ways to travel</Heading>
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {MODES.map((m, i) => <ModeTile key={m.name} mode={m} index={i} />)}
      </ul>

      <div className={`mt-8 rounded-[22px] bg-sage/70 px-5 py-5 ${styles.reveal}`}>
        <p className={`${SERIF} text-[1.3rem] font-[630] leading-tight text-ink`}>
          {trip.status === "ready" ? "Your trip is ready" : "Want a full plan?"}
        </p>
        <p className="mt-1 text-[13.5px] text-ink-muted">
          {trip.status === "ready"
            ? "See the day-by-day itinerary, transport timeline and Field Notes."
            : "RHYE can build a day-by-day trip with a suggested transport plan."}
        </p>
        <button
          type="button"
          onClick={() => setSection("trips")}
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#1F4A33] px-5 text-[14.5px] font-medium text-white shadow-[0_10px_24px_rgba(36,84,56,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {trip.status === "ready" ? "View trip" : "Go to Trips"}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** A way to travel: the name always visible, the explanation expands. */
function ModeTile({ mode: { name, icon: Icon, text }, index }: { mode: (typeof MODES)[number]; index: number }) {
  const [open, setOpen] = useState(false);
  const id = `mode-${index}`;
  return (
    <li className={`${styles.tile} ${styles.reveal}`} style={{ "--i": index } as React.CSSProperties}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-12 w-full items-center gap-2.5 rounded-[20px] px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage text-brand">
          <Icon size={16} aria-hidden="true" />
        </span>
        <span className="flex-1 text-[14.5px] font-semibold text-ink">{name}</span>
        <ChevronDown size={17} className={`${styles.chevron} text-ink-muted`} aria-hidden="true" />
      </button>
      <div id={id} className={styles.expand} data-open={open} inert={!open}>
        <div>
          <p className="px-4 pb-4 pl-[3.6rem] text-[13px] leading-relaxed text-ink-muted">{text}</p>
        </div>
      </div>
    </li>
  );
}

/* ── Flights ─────────────────────────────────────────────── */

function Flights({ origin, destination, state, startDate }: { origin: string; destination: string; state: string; startDate?: string }) {
  const data = useFlightFares(origin, destination, startDate);
  return (
    <section aria-labelledby="spatial-flights-heading">
      <Heading id="spatial-flights-heading" icon={Plane}>Flight fares</Heading>

      {data.status === "loading" && <Loading>Checking recent fares…</Loading>}

      {(data.status === "error" || data.status === "unavailable" || data.status === "no_origin_airport") && (
        <Notice title="No fares to show" icon={<Plane size={17} aria-hidden="true" />}>{data.message}</Notice>
      )}

      {data.status === "ok" && (
        <>
          <p className="-mt-1 mb-4 text-[13px] leading-relaxed text-ink-muted">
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
            <ul className="space-y-3 @container">
              {data.fares.map((f, i) => <FlightTicket key={f.airport.code} f={f} from={data.origin} index={i} />)}
            </ul>
          )}

          {data.noFares.length > 0 && data.fares.length > 0 && (
            <p className="mt-2.5 text-[12.5px] text-ink-muted">No recent fares to {data.noFares.map((a) => a.city).join(", ")}.</p>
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

/** One fare as an airline ticket: codes and route across the top, fare and booking link on the stub. */
function FlightTicket({ f, from, index }: { f: FareOption; from: { code: string; name: string }; index: number }) {
  return (
    <li className={`${styles.ticket} ${styles.reveal} flex flex-col overflow-hidden @xl:flex-row`} style={{ "--i": index } as React.CSSProperties}>
      <div className="min-w-0 flex-1 px-5 pb-4 pt-4">
        <p className="flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
          <span className="truncate">{f.airline || "Airline not listed"}</span>
          <span className="shrink-0">One-way · {stopsLabel(f.stops)}</span>
        </p>

        <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-end gap-3">
          <div>
            <p className={`${SERIF} text-[2.1rem] font-[630] leading-none tracking-[-0.02em] text-ink`}>{from.code}</p>
            <p className="mt-1.5 text-[12.5px] text-ink-muted">{from.name}</p>
            <p className="font-mono text-[14px] font-medium text-ink">{f.departureTime}</p>
          </div>
          <div className="pb-7 text-center" aria-hidden="true">
            <p className="font-mono text-[11px] text-ink-muted">{f.durationMin ? duration(f.durationMin) : "—"}</p>
            <div className={`${styles.flightPath} mt-2`}>
              <span className="absolute -left-0.5 -top-[4px] h-1.5 w-1.5 rounded-full bg-brand" />
              <Plane size={15} className="absolute left-1/2 -top-[8.5px] -translate-x-1/2 rotate-45 bg-white px-0.5 text-brand" />
              <span className="absolute -right-0.5 -top-[4px] h-1.5 w-1.5 rounded-full border border-brand bg-white" />
            </div>
          </div>
          <div className="text-right">
            <p className={`${SERIF} text-[2.1rem] font-[630] leading-none tracking-[-0.02em] text-ink`}>{f.airport.code}</p>
            <p className="mt-1.5 text-[12.5px] text-ink-muted">{f.airport.city}</p>
            <p className="font-mono text-[14px] text-transparent" aria-hidden="true">·</p>
          </div>
        </div>
        <p className="sr-only">
          {f.airline || "Airline not listed"}, {from.name} to {f.airport.city}, departs {dayFull(f.departureDate)} at {f.departureTime}.
          {f.durationMin ? ` Journey time ${duration(f.durationMin)}.` : ""} {stopsLabel(f.stops)}.
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3">
          <div>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Departs</dt>
            <dd className="text-[13px] text-ink">{shortDay(f.departureDate)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Duration</dt>
            <dd className="text-[13px] text-ink">{f.durationMin ? duration(f.durationMin) : "Not listed"}</dd>
          </div>
        </dl>
      </div>

      <div className={`${styles.stub} ${styles.stubSide} flex shrink-0 flex-row items-center justify-between gap-4 px-5 py-4 @xl:w-[184px] @xl:flex-col @xl:items-start @xl:justify-center`}>
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Lowest fare</p>
          <p className={`${SERIF} text-[1.65rem] font-[630] leading-tight tracking-[-0.01em] text-ink`}>{inr(f.price)}</p>
          <p className="text-[11.5px] text-ink-muted">{f.foundOn ? `Fare found ${dayShort(f.foundOn)}` : "Date found not shown"}</p>
        </div>
        <a
          href={f.link}
          target="_blank"
          rel="sponsored noopener noreferrer"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#1C3124]/25 bg-white px-4 text-[13px] font-medium text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand @xl:mt-3"
        >
          Check on Aviasales<ExternalLink size={12} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </li>
  );
}

/* ── Trains ──────────────────────────────────────────────── */

function Trains({ origin, destination, state, startDate, permit }: {
  origin: string; destination: string; state: string; startDate?: string; permit?: string;
}) {
  const data = useTrainTimes(origin, destination, startDate);
  return (
    <section aria-labelledby="spatial-trains-heading">
      <Heading id="spatial-trains-heading" icon={TrainFront}>Trains</Heading>

      {data.status === "loading" && <Loading>Checking train timetables…</Loading>}

      {(data.status === "error" || data.status === "unavailable" || data.status === "no_origin_station") && (
        <Notice title="No trains to show" icon={<TrainFront size={17} aria-hidden="true" />}>{data.message}</Notice>
      )}

      {data.status === "ok" && (
        <>
          <p className="-mt-1 mb-4 text-[13px] leading-relaxed text-ink-muted">
            Direct trains from {data.origin.name} ({data.origin.code}) to railheads in or serving {state}, for{" "}
            {dayFull(data.date)}{data.isTripDate ? ", your trip's start date" : " (a sample date; add trip dates to check yours)"}.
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
              <div key={station.code} className="mt-4 first:mt-0">
                <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  To {station.name} ({station.code}){station.state !== state ? `, ${station.state}` : ""}
                </p>
                {date !== data.date && (
                  <p className="mb-2.5 rounded-2xl bg-sage/70 px-3.5 py-2.5 text-[13px] text-ink">
                    No direct train on {dayFull(data.date)}. Closest date with direct trains:{" "}
                    <strong className="font-semibold">{dayFull(date)}</strong>{date < data.date ? " (earlier)" : ""}.
                  </p>
                )}
                <ul className="space-y-3 @container">
                  {trains.map((t, i) => <TrainTicket key={`${t.number}-${t.from.code}`} t={t} date={date} state={state} permit={permit} index={i} />)}
                </ul>
              </div>
            ))
          )}

          {data.noTrains.length > 0 && data.stations.length > 0 && (
            <p className="mt-2.5 text-[12.5px] text-ink-muted">No direct trains to {data.noTrains.map((s) => s.name).join(", ")} on that date.</p>
          )}
          <p className="mt-2 flex flex-wrap items-center gap-x-1 text-[12px] text-ink-muted">
            Timetable data from RailCore; not affiliated with Indian Railways. Timings can change.
            <a href={IRCTC} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand underline-offset-2 hover:underline">
              Check seats on IRCTC<ExternalLink size={12} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
            </a>
          </p>
        </>
      )}
    </section>
  );
}

/** The railway ticket, refined: every field of the live TrainCard, in the homepage's type and materials. */
function TrainTicket({ t, date, state, permit, index }: { t: TrainOption; date: string; state: string; permit?: string; index: number }) {
  const cheapest = t.fares[0];
  const otherFares = t.fares.slice(1);
  return (
    <li className={`${styles.ticket} ${styles.reveal} flex flex-col overflow-hidden @xl:flex-row`} style={{ "--i": index } as React.CSSProperties}>
      <div className="min-w-0 flex-1 px-5 pb-4 pt-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">Train {t.number} · {t.name}</p>

        <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-end gap-3">
          <div>
            <p className={`${SERIF} text-[2.1rem] font-[630] leading-none tracking-[-0.02em] text-ink`}>{t.from.code}</p>
            <p className="mt-1.5 text-[12.5px] text-ink-muted">{t.from.name}</p>
            <p className="font-mono text-[14px] font-medium text-ink">{t.departureTime}</p>
          </div>
          <div className="pb-7 text-center" aria-hidden="true">
            <p className="font-mono text-[11px] text-ink-muted">{duration(t.durationMin)}</p>
            <div className={`${styles.flightPath} mt-2`}>
              <span className="absolute -left-0.5 -top-[4px] h-1.5 w-1.5 rounded-full bg-brand" />
              <TrainFront size={15} className="absolute left-1/2 -top-[8.5px] -translate-x-1/2 bg-white px-0.5 text-brand" />
              <span className="absolute -right-0.5 -top-[4px] h-1.5 w-1.5 rounded-full border border-brand bg-white" />
            </div>
          </div>
          <div className="text-right">
            <p className={`${SERIF} text-[2.1rem] font-[630] leading-none tracking-[-0.02em] text-ink`}>{t.to.code}</p>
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

      <div className={`${styles.stub} ${styles.stubSide} flex shrink-0 flex-row items-center justify-between gap-4 px-5 py-4 @xl:w-[184px] @xl:flex-col @xl:items-start @xl:justify-center`}>
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">{cheapest ? "From" : "Fare"}</p>
          {cheapest ? (
            <>
              <p className={`${SERIF} text-[1.65rem] font-[630] leading-tight tracking-[-0.01em] text-ink`}>{inr(cheapest.fare)}</p>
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
