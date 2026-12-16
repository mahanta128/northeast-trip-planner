"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeftRight, ArrowRight } from "lucide-react";
import PlaceCombobox from "./PlaceCombobox";
import { DESTINATION_SUGGESTIONS, ORIGIN_SUGGESTIONS } from "@/lib/places/northeast";
import { exploreUrl, validateJourney } from "@/lib/explorer/journey";

interface Props {
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  /** Set when the form sits on a dark photo, so the error stays readable. */
  onDark?: boolean;
}

/**
 * Origin → destination search. "Plan journey" opens the Travel Explorer
 * (/explore) for that journey, on the Transport section.
 */
export default function JourneySearch({ from, to, onFromChange, onToChange, onDark = false }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");

  function swap() {
    onFromChange(to);
    onToChange(from);
    setError("");
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const check = validateJourney(from, to);
    if (!check.ok) return setError(check.error);
    setError("");
    router.push(exploreUrl(check.origin, check.destination.name));
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Plan a journey" className="w-full">
      <div className="flex flex-col sm:flex-row sm:items-center rounded-[28px] sm:rounded-full border border-line bg-surface p-2 shadow-[0_2px_14px_rgba(32,33,36,0.06)]">
        <div className="min-w-0 sm:flex-1 rounded-2xl sm:rounded-full px-4 sm:pl-6 py-2.5 focus-within:ring-2 focus-within:ring-brand">
          <PlaceCombobox
            label="From"
            name="from"
            value={from}
            onChange={(v) => { onFromChange(v); setError(""); }}
            suggestions={ORIGIN_SUGGESTIONS}
            placeholder="City or town"
          />
        </div>

        {/* Swap: sits on the divider between the stacked fields on mobile, inline on larger screens */}
        <div className="relative h-px mx-4 bg-line sm:mx-1 sm:h-auto sm:bg-transparent">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className="absolute right-0 top-1/2 -translate-y-1/2 sm:static sm:translate-y-0 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-sage transition-colors focus-visible:outline-2 focus-visible:outline-brand"
          >
            <ArrowLeftRight size={18} strokeWidth={1.8} className="rotate-90 sm:rotate-0" aria-hidden="true" />
          </button>
        </div>

        <div className="min-w-0 sm:flex-1 rounded-2xl sm:rounded-full px-4 sm:pl-6 py-2.5 mb-2 sm:mb-0 focus-within:ring-2 focus-within:ring-brand">
          <PlaceCombobox
            label="To"
            name="to"
            value={to}
            onChange={(v) => { onToChange(v); setError(""); }}
            suggestions={DESTINATION_SUGGESTIONS}
            placeholder="Where to?"
          />
        </div>

        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-7 py-3.5 sm:py-4 text-[16px] font-semibold text-white hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Plan journey
          <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <p role="alert" aria-live="polite" className={`min-h-[1.25rem] mt-2 px-4 text-[13.5px] ${onDark ? "font-medium text-[#FFD9CF]" : "text-[#A13B2B]"}`}>
        {error}
      </p>
    </form>
  );
}
