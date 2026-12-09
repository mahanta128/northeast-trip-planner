"use client";

import { useState } from "react";
import JourneySearch from "./JourneySearch";

/** Example routes shown as shortcuts. Editorial picks — not ranked by any usage data. */
const POPULAR_JOURNEYS: { from: string; to: string }[] = [
  { from: "Guwahati", to: "Shillong" },
  { from: "Guwahati", to: "Tawang" },
  { from: "Shillong", to: "Dawki" },
];

export default function HomeHero({ illustration }: { illustration: React.ReactNode }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  return (
    <section aria-labelledby="hero-heading" className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12 pt-6 sm:pt-10 lg:pt-14 pb-10 lg:pb-14">
      <div className="grid grid-cols-1 lg:grid-cols-[55fr_45fr] items-center gap-10 lg:gap-8">
        <div className="min-w-0">
          <h1
            id="hero-heading"
            className="text-[2.35rem] leading-[1.06] sm:text-[3.1rem] lg:text-[2.75rem] xl:text-[3.6rem] font-bold tracking-[-0.035em] text-ink"
          >
            Discover how to explore
            <br className="hidden sm:block" /> Northeast India.
          </h1>
          <p className="mt-3 sm:mt-4 text-[1.05rem] sm:text-[1.3rem] text-ink-muted">
            By air, rail and road. One journey at a time.
          </p>

          <div className="mt-7 sm:mt-9 max-w-[720px]">
            <JourneySearch from={from} to={to} onFromChange={setFrom} onToChange={setTo} />
          </div>

          <div className="mt-1 sm:mt-2">
            <h2 className="text-[15px] text-ink">Popular journeys</h2>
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
                    className="rounded-full border border-line bg-sage/70 px-4 py-2 text-[14.5px] text-ink hover:bg-sage hover:border-[#CBD6C6] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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

        <div className="mx-auto w-full max-w-[420px] sm:max-w-[520px] lg:max-w-none">{illustration}</div>
      </div>
    </section>
  );
}
