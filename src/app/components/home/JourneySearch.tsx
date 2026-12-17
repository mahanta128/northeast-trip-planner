"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeftRight, ArrowRight, MapPin } from "lucide-react";
import PlaceCombobox from "./PlaceCombobox";
import refinedStyles from "./refined/searchRefined.module.css";
import { DESTINATION_SUGGESTIONS, ORIGIN_SUGGESTIONS } from "@/lib/places/northeast";
import { exploreUrl, validateJourney } from "@/lib/explorer/journey";

interface Props {
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  /** Set when the form sits on a dark photo, so the error stays readable. */
  onDark?: boolean;
  /** Desktop hero styling: a divider between the two fields, the darker green button. */
  hero?: boolean;
  /** Design-lab refined hero: richer glass, eased focus, tactile button. Behaviour is unchanged. */
  refined?: boolean;
}

/**
 * Origin → destination search. "Plan journey" opens the Travel Explorer
 * (/explore) for that journey, on the Transport section.
 */
export default function JourneySearch({ from, to, onFromChange, onToChange, onDark = false, hero = false, refined = false }: Props) {
  const r = refined ? refinedStyles : null;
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
      <div className={`flex flex-col sm:flex-row sm:items-center lg-glass rounded-[28px] sm:rounded-full p-2 sm:p-2.5 ${r?.glass ?? ""}`}>
        <div className={`min-w-0 sm:flex-1 rounded-2xl sm:rounded-full px-4 sm:pl-6 py-1.5 ${r ? r.field : "focus-within:ring-2 focus-within:ring-brand"}`}>
          <PlaceCombobox
            label="From"
            name="from"
            value={from}
            onChange={(v) => { onFromChange(v); setError(""); }}
            suggestions={ORIGIN_SUGGESTIONS}
            placeholder="City or town"
            icon={<MapPin size={18} strokeWidth={2} />}
          />
        </div>

        {/* Swap: sits on the divider between the stacked fields on mobile, inline on larger screens */}
        <div className="relative h-px mx-4 bg-line sm:mx-1 sm:h-auto sm:bg-transparent">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className={`absolute right-0 top-1/2 -translate-y-1/2 sm:static sm:translate-y-0 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white/70 text-ink hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-brand ${r?.swap ?? ""}`}
          >
            <ArrowLeftRight size={18} strokeWidth={1.8} className="rotate-90 sm:rotate-0" aria-hidden="true" />
          </button>
        </div>
        {hero && <div aria-hidden="true" className="ml-4 hidden h-12 w-px bg-line sm:block" />}

        <div className={`min-w-0 sm:flex-1 rounded-2xl sm:rounded-full px-4 sm:pl-6 py-1.5 mb-2 sm:mb-0 ${r ? r.field : "focus-within:ring-2 focus-within:ring-brand"}`}>
          <PlaceCombobox
            label="To"
            name="to"
            value={to}
            onChange={(v) => { onToChange(v); setError(""); }}
            suggestions={DESTINATION_SUGGESTIONS}
            placeholder="Where to?"
            icon={<MapPin size={18} strokeWidth={2} />}
          />
        </div>

        <button
          type="submit"
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full ${hero ? "bg-[#1F4A33] font-medium" : "bg-brand font-semibold"} px-8 py-3.5 sm:py-[18px] text-[16px] sm:text-[17px] text-white shadow-[0_10px_24px_rgba(36,84,56,0.28)] hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${r?.plan ?? ""}`}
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
