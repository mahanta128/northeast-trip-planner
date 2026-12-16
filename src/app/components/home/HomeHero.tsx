"use client";

import { useState } from "react";
import JourneySearch from "./JourneySearch";
import WindowView from "./WindowView";

/** Example routes shown as shortcuts. Editorial picks — not ranked by any usage data. */
const POPULAR_JOURNEYS: { from: string; to: string }[] = [
  { from: "Guwahati", to: "Shillong" },
  { from: "Guwahati", to: "Tawang" },
  { from: "Shillong", to: "Dawki" },
];

/**
 * Home hero: headline and journey search on the left, an aircraft window
 * looking out over the Northeast (with RHYE on the sill) on the right.
 * The site header sits on top of it (SiteHeader variant="overlay").
 */
export default function HomeHero({ mascot }: { mascot?: string | null }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-x-clip bg-[#EDF2F6]">
      {/* Soft clouds */}
      <div aria-hidden="true" className="absolute -z-10 left-[55%] top-[70%] h-[220px] w-[620px] rounded-full bg-white/85 blur-[30px]" />
      <div aria-hidden="true" className="absolute -z-10 -left-20 top-[78%] h-[220px] w-[700px] rounded-full bg-white/90 blur-[34px]" />
      <div aria-hidden="true" className="absolute -z-10 left-[82%] top-[10%] h-[140px] w-[360px] rounded-full bg-white/80 blur-[26px]" />

      {/*
        Phones and tablets: headline, then the window (so RHYE is on the first
        screen), then the search. From lg up: text on the left, window on the right.
      */}
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-y-8 px-5 pb-16 pt-24 sm:px-8 sm:pt-28 lg:grid-cols-[minmax(0,540px)_1fr] lg:grid-rows-[auto_auto] lg:gap-x-8 lg:gap-y-0 lg:px-12 lg:pb-20">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1 lg:self-end">
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-brand">Eight states · by air, rail and road</p>
          <h1
            id="hero-heading"
            className="mt-4 text-[2.5rem] font-bold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[3.4rem] xl:text-[3.75rem]"
          >
            Discover how to explore Northeast India.
          </h1>
          <p className="mt-4 text-[1.1rem] text-ink-muted sm:text-[1.25rem]">
            Your window seat to the hills, valleys and rivers of the Northeast.
          </p>
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <WindowView mascot={mascot} />
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-start-2 lg:self-start">
          <div className="lg:mt-10">
            <JourneySearch from={from} to={to} onFromChange={setFrom} onToChange={setTo} />
          </div>

          <div className="mt-1">
            <h2 className="text-[14px] text-ink">Popular journeys</h2>
            <ul className="mt-3 flex flex-wrap gap-2.5" aria-label="Popular journeys">
              {POPULAR_JOURNEYS.map((j) => (
                <li key={`${j.from}-${j.to}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setFrom(j.from);
                      setTo(j.to);
                    }}
                    aria-label={`Use ${j.from} to ${j.to}`}
                    className="rounded-full border border-[#DCE3DA] bg-white px-4 py-2.5 text-[14.5px] text-ink transition hover:-translate-y-px hover:border-[#C3CEC0] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    {j.from} <span aria-hidden="true">→</span> {j.to}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[15px] text-ink">
            <span className="inline-flex items-start gap-2.5">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" className="mt-[2px] shrink-0 text-brand">
                <path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Routes, travel costs, permits and local insights.
            </span>
            <span className="rounded-full bg-sage px-2.5 py-0.5 text-[12px] font-medium text-brand">Route Explorer coming soon</span>
          </p>
        </div>
      </div>
    </section>
  );
}
