"use client";

import { useState } from "react";
import { Compass, Mountain, Plane, Route, Waves, type LucideIcon } from "lucide-react";
import JourneySearch from "./JourneySearch";
import HeroScene from "./HeroScene";
import HeroDesktop from "./HeroDesktop";
import HeroSceneRefined from "./refined/HeroSceneRefined";
import HeroDesktopRefined from "./refined/HeroDesktopRefined";
import { NE_DESTINATIONS } from "@/lib/places/northeast";

/** Example routes shown as shortcuts. Editorial picks — not ranked by any usage data. */
const POPULAR_JOURNEYS: { from: string; to: string; icon: LucideIcon }[] = [
  { from: "Delhi", to: "Guwahati", icon: Plane },
  { from: "Bengaluru", to: "Shillong", icon: Waves },
  { from: "Mumbai", to: "Tawang", icon: Mountain },
];

/** Figures from our own data — no invented traffic or user numbers. */
const STATS: { value: string; label: string; detail: string; icon: LucideIcon }[] = [
  { value: "8", label: "States", detail: "A connected Northeast", icon: Plane },
  { value: `${Math.floor(NE_DESTINATIONS.length / 10) * 10}+`, label: "Places", detail: "From hidden gems to iconic trails", icon: Mountain },
  { value: "3", label: "Ways to travel", detail: "By air, rail and road", icon: Route },
];

/** Secondary text on the pale sky: #5F6862 is 5.11:1 on #EDF2F6 (ink-muted is 4.48:1). */
const MUTED_ON_SKY = "text-[#5F6862]";

/**
 * Home hero. From xl up: the fixed desktop canvas (HeroDesktop).
 * Below xl: headline, then the misty-hills scene with the window, rock and
 * RHYE (HeroScene), then the search; side by side from lg.
 * The site header sits on top of it (SiteHeader variant="overlay").
 */
/** variant "refined" is the design-lab cinematic hero (see ./refined); the homepage uses "original". */
export default function HomeHero({ mascot, variant = "original" }: { mascot?: string | null; variant?: "original" | "refined" }) {
  const refined = variant === "refined";
  const Desktop = refined ? HeroDesktopRefined : HeroDesktop;
  const Scene = refined ? HeroSceneRefined : HeroScene;
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  return (
    <section className="relative isolate overflow-clip bg-[#EEF2F4] [container-type:inline-size]">
      <Desktop
        mascot={mascot}
        from={from}
        to={to}
        onFromChange={setFrom}
        onToChange={setTo}
        journeys={POPULAR_JOURNEYS}
        stats={STATS}
      />

      {/* Phones, tablets and small laptops */}
      <div className="xl:hidden">
      {/* Soft haze */}
      <div aria-hidden="true" className="absolute -z-10 -left-40 top-[-10%] h-[620px] w-[900px] rounded-full bg-white/90 blur-[60px]" />
      <div aria-hidden="true" className="absolute -z-10 left-[30%] bottom-[-8%] h-[260px] w-[900px] rounded-full bg-white/80 blur-[50px]" />

      <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 gap-y-10 px-5 pb-16 pt-24 sm:px-8 sm:pt-28 lg:grid-cols-[minmax(0,1fr)_clamp(300px,calc(100vw-740px),420px)] lg:grid-rows-[auto_auto] lg:gap-x-6 lg:gap-y-0 lg:px-12 lg:pb-14 lg:pt-32 xl:pt-[150px]">
        <div className="relative z-10 min-w-0 lg:col-start-1 lg:row-start-1 lg:self-end">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink sm:text-[12px] sm:tracking-[0.22em]">Eight states · by air, rail and road</p>
          <h1 className="mt-5 [font-family:var(--font-serif-display),Georgia,serif] text-[2.9rem] font-[630] leading-[1.02] tracking-[-0.03em] text-[#121614] [font-variation-settings:'opsz'_40] sm:text-[4rem]">
            Discover how to explore Northeast India.
          </h1>
          <p className={`mt-6 max-w-[34rem] text-[1.15rem] leading-relaxed sm:text-[1.35rem] ${MUTED_ON_SKY}`}>
            Your window seat to the hills, valleys and rivers of the Northeast.
          </p>
        </div>

        <div className="-mx-5 -mt-4 sm:mx-auto sm:w-full sm:max-w-[560px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:max-w-none lg:self-center">
          <Scene mascot={mascot} />
        </div>

        <div className="relative z-10 min-w-0 lg:col-start-1 lg:row-start-2 lg:self-start">
          <div id="journey-search" className="relative z-20 scroll-mt-28 lg:mt-10">
            <JourneySearch refined={refined} from={from} to={to} onFromChange={setFrom} onToChange={setTo} />
          </div>

          <div className="mt-1">
            <h2 className={`text-[15px] ${MUTED_ON_SKY}`}>Popular journeys</h2>
            <ul className="mt-3 flex flex-wrap gap-2.5" aria-label="Popular journeys">
              {POPULAR_JOURNEYS.map(({ from: f, to: t, icon: Icon }) => (
                <li key={`${f}-${t}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setFrom(f);
                      setTo(t);
                    }}
                    aria-label={`Use ${f} to ${t}`}
                    className="lg-glass lg-glass-interactive inline-flex items-center gap-2 rounded-full px-3.5 py-2.5 text-[14.5px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <Icon size={18} strokeWidth={1.8} className="text-brand" aria-hidden="true" />
                    {f}&nbsp;<span aria-hidden="true">→</span>&nbsp;{t}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-7 flex items-center gap-3 text-[15px] text-ink">
            <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1F4A33] text-white">
              <Compass size={14} strokeWidth={2} />
            </span>
            Routes, travel costs, permits and local insights.
          </p>

          <dl className="mt-9 grid grid-cols-3 gap-4 border-t border-[#D9DDD9] pt-6">
            {STATS.map(({ value, label, detail, icon: Icon }) => (
              <div key={label} className="flex flex-col">
                <dt className="order-3 mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#1F4A33]">{label}</dt>
                <dd className="order-1"><Icon size={26} strokeWidth={1.3} className="text-[#1F4A33]" aria-hidden="true" /></dd>
                <dd className="order-2 mt-1 [font-family:var(--font-serif-display),Georgia,serif] text-[28px] font-semibold leading-tight text-ink">{value}</dd>
                <dd className={`order-4 mt-1.5 text-[12.5px] leading-snug ${MUTED_ON_SKY}`}>{detail}</dd>
              </div>
            ))}
          </dl>

        </div>
      </div>

      </div>
    </section>
  );
}
