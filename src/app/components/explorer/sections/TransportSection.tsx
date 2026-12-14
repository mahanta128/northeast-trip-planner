"use client";

import { ArrowRight, Bus, Car, CarTaxiFront, Info, Plane, Shuffle, TrainFront, type LucideIcon } from "lucide-react";
import { PERMIT_INFO } from "@/app/lib/tripData";
import { straightLineKm } from "@/lib/explorer/journey";
import { useExplorer } from "../ExplorerContext";
import { Notice, SectionHeader, SubHeading } from "./SectionShell";
import FlightFares from "./FlightFares";
import TrainTimes from "./TrainTimes";

/*
 * Transport overview: the journey, a computed straight-line distance, the
 * curated permit guide, recent flight fares (Travelpayouts / Aviasales data,
 * see FlightFares), direct trains (RailCore timetables, see TrainTimes) and
 * plain explanations of the ways people travel. No bus schedules are shown,
 * and no train seat availability.
 */
const MODES: { name: string; icon: LucideIcon; text: string }[] = [
  { name: "Flights", icon: Plane, text: "Fly to an airport in the Northeast, then continue by road. Recent fares are shown above." },
  { name: "Trains", icon: TrainFront, text: "Long-distance trains run to railheads across the Northeast. Direct trains are shown above." },
  { name: "Bus and shared transport", icon: Bus, text: "Buses and shared vehicles link many towns. Departures vary locally, so confirm on the ground." },
  { name: "Private taxi", icon: CarTaxiFront, text: "A car with a driver gives you flexibility on hill roads and between sights." },
  { name: "Self-drive", icon: Car, text: "Possible on some routes. Plan for mountain driving, daylight hours and any permit rules." },
  { name: "Mixed transport", icon: Shuffle, text: "Most trips combine modes, for example a flight or train to a hub, then road travel." },
];

export default function TransportSection() {
  const { origin, destination, originCoords, destinationCoords, trip, setSection } = useExplorer();
  const permit = PERMIT_INFO[destination.state];
  const km = originCoords && destinationCoords ? Math.round(straightLineKm(originCoords, destinationCoords) / 10) * 10 : null;
  const place = destination.name === destination.state ? destination.name : `${destination.name}, ${destination.state}`;
  const legs = trip.status === "ready" ? trip.plan?.transport ?? [] : [];

  return (
    <div>
      <SectionHeader eyebrow="Transport" title={`${origin} to ${destination.name}`}>
        <p className="flex flex-wrap items-center gap-x-2">
          <span>{origin}</span><ArrowRight size={14} aria-hidden="true" /><span>{place}</span>
        </p>
      </SectionHeader>

      <SubHeading>Route overview</SubHeading>
      <dl className="divide-y divide-line rounded-2xl border border-line bg-surface">
        <div className="px-4 py-3">
          <dt className="text-[12.5px] text-ink-muted">Distance</dt>
          <dd className="mt-0.5 text-[14.5px] text-ink">
            {km != null
              ? <>About {km.toLocaleString("en-IN")} km apart in a straight line. Travel distances by road, rail or air are longer.</>
              : <>We don&apos;t have map coordinates for {destinationCoords ? origin : place} yet, so we can&apos;t show the distance.</>}
          </dd>
        </div>
        {permit && (
          <div className="px-4 py-3">
            <dt className="text-[12.5px] text-ink-muted">Permits · from Rhinotrek&apos;s permit guide</dt>
            <dd className="mt-0.5 text-[14.5px] text-ink">
              {permit.required ? <><strong className="font-semibold">{permit.name}</strong> required. </> : null}
              {permit.tip}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-4">
        <Notice title="Bus schedules and train seats aren't shown" icon={<Info size={17} aria-hidden="true" />}>
          Rhinotrek doesn&apos;t show bus schedules or train seat availability. Check IRCTC or local operators before
          you book.
        </Notice>
      </div>

      <FlightFares origin={origin} destination={destination.name} state={destination.state} startDate={trip.request.startDate} />

      <TrainTimes
        origin={origin}
        destination={destination.name}
        state={destination.state}
        startDate={trip.request.startDate}
        permit={permit?.required ? permit.name : undefined}
      />

      {legs.length > 0 && (
        <>
          <SubHeading>From your trip plan</SubHeading>
          <p className="-mt-1 mb-2.5 text-[12.5px] text-ink-muted">AI-estimated when your trip was created. Verify before booking.</p>
          <ol className="space-y-2">
            {legs.map((l, i) => (
              <li key={i} className="rounded-2xl border border-line bg-surface px-4 py-3">
                <p className="text-[14.5px] font-medium text-ink">{l.leg}</p>
                <p className="mt-0.5 text-[13px] text-ink-muted">{[l.mode, l.duration, l.cost].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ol>
        </>
      )}

      <SubHeading>Ways to travel</SubHeading>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {MODES.map(({ name, icon: Icon, text }) => (
          <li key={name} className="rounded-2xl border border-line bg-surface px-4 py-3">
            <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
              <Icon size={17} className="text-brand" aria-hidden="true" />
              {name}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">{text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-7 rounded-2xl bg-sage/60 px-4 py-4">
        <p className="text-[14.5px] font-semibold text-ink">
          {trip.status === "ready" ? "Your trip is ready" : "Want a full plan?"}
        </p>
        <p className="mt-0.5 text-[13.5px] text-ink-muted">
          {trip.status === "ready"
            ? "See the day-by-day itinerary, transport timeline and Field Notes."
            : "RHYE can build a day-by-day trip with a suggested transport plan."}
        </p>
        <button
          type="button"
          onClick={() => setSection("trips")}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[14px] font-semibold text-white hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {trip.status === "ready" ? "View trip" : "Go to Trips"}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
