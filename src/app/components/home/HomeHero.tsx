"use client";

import { useState } from "react";
import Image from "next/image";
import JourneySearch from "./JourneySearch";
import { HERO_PHOTO } from "./photos";

/** Example routes shown as shortcuts. Editorial picks — not ranked by any usage data. */
const POPULAR_JOURNEYS: { from: string; to: string }[] = [
  { from: "Guwahati", to: "Shillong" },
  { from: "Guwahati", to: "Tawang" },
  { from: "Shillong", to: "Dawki" },
];

/**
 * Full-bleed photographic hero. The site header sits on top of it (see
 * SiteHeader variant="overlay"). The photo lives in its own clipped layer so
 * the search suggestions can still drop below the hero.
 */
export default function HomeHero({ mascot }: { mascot?: string | null }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  return (
    <section aria-labelledby="hero-heading" className="relative isolate">
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden bg-[#1F3A2A]">
        <Image src={HERO_PHOTO.src} alt="" fill priority sizes="100vw" className="object-cover object-[50%_60%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0E1A12]/80 via-[#0E1A12]/45 to-[#0E1A12]/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E1A12]/70 via-transparent to-[#0E1A12]/50" />
      </div>

      <div className="mx-auto flex min-h-[100svh] max-w-[1280px] flex-col justify-center px-5 pb-20 pt-28 sm:min-h-[780px] sm:px-8 sm:pt-32 lg:max-h-[960px] lg:px-12">
        <div className="max-w-[760px]">
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/75">Eight states · by air, rail and road</p>
          <h1
            id="hero-heading"
            className="mt-4 text-[2.5rem] font-bold leading-[1.04] tracking-[-0.035em] text-white sm:text-[3.4rem] xl:text-[4.1rem]"
          >
            Discover how to explore
            <br className="hidden sm:block" /> Northeast India.
          </h1>
          <p className="mt-4 text-[1.1rem] text-white/85 sm:text-[1.3rem]">One journey at a time.</p>

          <div className="mt-8 sm:mt-10">
            <JourneySearch from={from} to={to} onFromChange={setFrom} onToChange={setTo} onDark />
          </div>

          <div className="mt-1">
            <h2 className="text-[14px] text-white/80">Popular journeys</h2>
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
                    className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-[14.5px] text-white backdrop-blur-md transition hover:-translate-y-px hover:bg-white/20 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {j.from} <span aria-hidden="true">→</span> {j.to}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[15px] text-white/90">
            <span className="inline-flex items-start gap-2.5">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" className="mt-[2px] shrink-0 text-[#B9E0C4]">
                <path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Routes, travel costs, permits and local insights.
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[12px] font-medium text-white backdrop-blur-md">Route Explorer coming soon</span>
          </p>
        </div>
      </div>

      {mascot && (
        // RHYE, kept small, standing on the bottom edge of the photo.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mascot}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-[max(1.25rem,calc((100vw-1280px)/2+3rem))] hidden h-[200px] w-auto drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)] lg:block"
        />
      )}

      <p className="pointer-events-none absolute inset-x-0 bottom-5 mx-auto hidden max-w-[1280px] px-5 font-mono text-[11px] uppercase tracking-[0.14em] text-white/70 sm:block sm:px-8 lg:px-12">
        {HERO_PHOTO.place}
      </p>
    </section>
  );
}
