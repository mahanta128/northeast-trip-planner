"use client";

import { useState } from "react";
import { BookOpen, RotateCcw } from "lucide-react";
import { LoadingState, TripDetailsForm, tripSummary } from "../../TripPlannerForm";
import { useExplorer } from "../ExplorerContext";
import { isPlannerState } from "@/lib/places/northeast";
import { Notice, SectionHeader, SubHeading } from "./SectionShell";

/**
 * Trips reuses the existing trip generator (/api/plan) and Journey Dossier.
 * Nothing is generated until the traveller asks; the result is kept in the
 * Explorer context, so switching sections never regenerates it.
 */
export default function TripsSection() {
  const { origin, destination, trip, generateTrip, openDossier, selectedMarkerId, setSelectedMarkerId } = useExplorer();
  const [editing, setEditing] = useState(false);
  const { status, request, context, plan, error } = trip;

  // The trip generator has season, permit and budget data for seven states; Tripura isn't one of them yet.
  if (!isPlannerState(destination.state)) {
    return (
      <div>
        <SectionHeader eyebrow="Trips" title="Create your trip" />
        <Notice title={`Day-by-day trips for ${destination.state} are coming soon`}>
          RHYE can&apos;t build a full itinerary for {destination.state} yet. You can still explore transport options and
          things to do in {destination.name} using the other sections.
        </Notice>
      </div>
    );
  }

  if (status === "loading") {
    return <LoadingState origin={origin} place={destination.name} />;
  }

  if (status === "error") {
    return (
      <div role="alert" className="pt-6">
        <SectionHeader eyebrow="Trips" title="We couldn't create this trip">
          <p>{error}</p>
        </SectionHeader>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => generateTrip(request)}
            className="rounded-full bg-brand px-5 py-2.5 text-[14.5px] font-semibold text-white hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => trip.reset()}
            className="rounded-full border border-line px-5 py-2.5 text-[14.5px] font-medium text-ink hover:bg-sage transition-colors focus-visible:outline-2 focus-visible:outline-brand"
          >
            Edit trip details
          </button>
        </div>
      </div>
    );
  }

  if (status === "ready" && plan) {
    // One entry per place, in day order; marker ids match the map's itinerary stops.
    return (
      <div>
        <SectionHeader eyebrow="Your trip" title={plan.tripTitle}>
          <p>{plan.summary}</p>
        </SectionHeader>

        <ul className="flex flex-wrap gap-1.5" aria-label="Trip details">
          {tripSummary(request, context).map((s) => (
            <li key={s} className="rounded-full bg-sage/70 px-2.5 py-1 text-[12.5px] text-ink">{s}</li>
          ))}
        </ul>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={openDossier}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-[14.5px] font-semibold text-white hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <BookOpen size={16} aria-hidden="true" />
            Open Journey Dossier
          </button>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-expanded={editing}
            className="inline-flex items-center gap-2 rounded-full border border-brand px-4 py-2.5 text-[14px] font-medium text-brand hover:bg-brand hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <RotateCcw size={15} aria-hidden="true" />
            {editing ? "Close" : "Adjust trip"}
          </button>
        </div>

        {editing && (
          <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
            <TripDetailsForm compact value={request} submitLabel="Regenerate trip" onSubmit={(r) => { setEditing(false); generateTrip(r); }} />
          </div>
        )}

        <SubHeading>Day by day</SubHeading>
        <ol className="space-y-2">
          {plan.itinerary.map((d) => {
            const id = `day-${d.day}`;
            const selected = selectedMarkerId === id;
            return (
              <li key={d.day}>
                <button
                  type="button"
                  onClick={() => setSelectedMarkerId(selected ? null : id)}
                  aria-pressed={selected}
                  className={`w-full rounded-2xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                    selected ? "border-brand bg-sage/60" : "border-line bg-surface hover:bg-workspace"
                  }`}
                >
                  <span className="flex items-baseline gap-3">
                    <span className="shrink-0 text-[12.5px] font-semibold text-brand">Day {d.day}</span>
                    <span className="text-[14.5px] font-medium text-ink">{d.location}</span>
                  </span>
                  {d.highlights.length > 0 && (
                    <span className="mt-1 block text-[13px] text-ink-muted line-clamp-2">{d.highlights.join(" · ")}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-[12.5px] text-ink-muted">
          The full dossier has the transport timeline, budget, Field Notes and reality checks.
        </p>
      </div>
    );
  }

  // idle — preferences only, nothing generated yet
  return (
    <div>
      <SectionHeader eyebrow="Trips" title="Create your trip">
        <p>{origin} → {destination.name === destination.state ? destination.name : `${destination.name}, ${destination.state}`}</p>
      </SectionHeader>
      <p className="mb-5 text-[14px] leading-relaxed text-ink-muted">
        RHYE builds a day-by-day itinerary with a suggested transport plan, budget and Field Notes.
        Adjust the details or keep the defaults. It takes about half a minute.
      </p>
      <div className="rounded-2xl border border-line bg-surface p-4">
        <TripDetailsForm compact value={request} submitLabel="Create my trip" onSubmit={generateTrip} />
      </div>
    </div>
  );
}
