"use client";

import Image from "next/image";
import { Compass, Leaf, MountainSnow, TreePine, type LucideIcon } from "lucide-react";
import JourneySearch from "./JourneySearch";
import { HERO_PHOTO } from "./photos";

/**
 * Desktop hero (xl and up): laid out on a fixed 1440 × 1024 canvas that
 * matches the design mock-up point for point, then scaled to the window
 * width. tan(atan2(100cqw, 1440px)) is the unitless ratio "section width /
 * 1440px" (CSS can't divide one length by another directly).
 *
 * Layers, back to front: the misty hills (cut from the mock-up, with its
 * text, window, RHYE and cards painted out), the live window with the
 * Dzükou photo, the rock in front of the window's lower edge, RHYE, then
 * the glass cards and the text and search on the left. The
 * "People · Places · Possibilities" line is part of the background image.
 */

const SERIF = "[font-family:var(--font-serif-display),Georgia,serif]";
const MUTED = "text-[#5F6862]";

/** Small glass cards to the right of the window. Decorative copy. */
const CARDS: { lines: [string, string]; icon: LucideIcon; style: React.CSSProperties }[] = [
  { lines: ["Breathtaking", "landscapes"], icon: MountainSnow, style: { left: 1219, top: 386, width: 164, height: 130, rotate: "-4.5deg" } },
  { lines: ["Authentic", "cultures"], icon: Leaf, style: { left: 1255, top: 524, width: 143, height: 126, rotate: "-2deg" } },
  { lines: ["Unforgettable", "journeys"], icon: TreePine, style: { left: 1267, top: 660, width: 150, height: 120, rotate: "3.5deg" } },
];

interface Props {
  mascot?: string | null;
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  journeys: { from: string; to: string }[];
  stats: { value: string; label: string; detail: string; icon: LucideIcon }[];
}

export default function HeroDesktop({ mascot, from, to, onFromChange, onToChange, journeys, stats }: Props) {
  return (
    <div className="relative hidden xl:block" style={{ height: "calc(1024 * 100cqw / 1440)" }}>
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: 1440, height: 1024, transform: "scale(tan(atan2(100cqw, 1440px)))" }}
      >
        {/* Misty hills */}
        <Image src="/hero/hero-hills.jpg" alt="" fill priority sizes="100vw" className="object-cover" />

        {/* The window: moulded frame, then the pane with the view */}
        <div
          className="absolute bg-white/85 shadow-[0_40px_80px_rgba(30,52,70,0.18),inset_0_-16px_34px_rgba(150,168,184,0.35),inset_0_12px_22px_rgba(255,255,255,0.95),inset_0_0_0_1px_rgba(255,255,255,0.9)]"
          style={{ left: 790, top: 130, width: 450, height: 712, borderRadius: "170px / 190px" }}
        >
          <div
            className="absolute overflow-hidden bg-[#CFE0EA] shadow-[0_0_0_3px_rgba(225,232,238,0.95),0_0_0_7px_rgba(255,255,255,0.6)]"
            style={{ left: 49, top: 37, right: 39, bottom: 30, borderRadius: "138px / 160px" }}
          >
            <Image
              src={HERO_PHOTO.src}
              alt="Green hills of the Dzükou Valley seen through an aircraft window"
              fill
              priority
              quality={90}
              // Portrait window over a landscape photo: the image is drawn about 62% of the page width wide.
              sizes="(min-width: 1280px) 62vw, 1px"
              className="object-cover object-[22%_50%]"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent" />
            <div aria-hidden="true" className="absolute inset-0 shadow-[inset_0_0_26px_rgba(255,255,255,0.45)]" style={{ borderRadius: "inherit" }} />
          </div>
        </div>

        {/* Rock and plants in front of the window's lower edge */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero/hero-rock-front.png" alt="" aria-hidden="true" className="pointer-events-none absolute max-w-none" style={{ left: 740, top: 730, width: 560, height: 294 }} />

        {mascot && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mascot}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute max-w-none drop-shadow-[0_18px_16px_rgba(20,35,28,0.35)]"
            style={{ left: 962, top: 487, height: 352, width: "auto" }}
          />
        )}

        {/* Glass cards */}
        <ul aria-hidden="true">
          {CARDS.map(({ lines, icon: Icon, style }) => (
            <li
              key={lines[0]}
              className="absolute flex flex-col justify-between rounded-[14px] border border-white/55 bg-white/[0.16] px-[18px] pb-[20px] pt-[22px] text-white shadow-[0_14px_34px_rgba(15,30,25,0.14),inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur-[10px] backdrop-saturate-[1.15]"
              style={style}
            >
              <Icon size={30} strokeWidth={1.3} />
              <span className="text-[16px] leading-[21px] [text-shadow:0_1px_6px_rgba(0,0,0,0.25)]">
                {lines[0]}
                <br />
                {lines[1]}
              </span>
            </li>
          ))}
        </ul>

        {/* Left column */}
        <p className="absolute font-mono text-[12.5px] uppercase tracking-[0.25em] text-[#1F4A33]" style={{ left: 88, top: 185 }}>
          Eight states · by air, rail and road
        </p>
        <h1
          id="hero-heading"
          className={`absolute ${SERIF} text-[78px] font-[630] leading-[72px] tracking-[-0.035em] text-[#121614] [font-variation-settings:'opsz'_40]`}
          style={{ left: 84, top: 222, width: 640 }}
        >
          Discover how to explore Northeast India.
        </h1>
        <p className={`absolute text-[21px] leading-[29px] ${MUTED}`} style={{ left: 88, top: 452, width: 470 }}>
          Your window seat to the hills, valleys and rivers of the Northeast.
        </p>

        <div className="absolute z-20" style={{ left: 80, top: 537, width: 628 }}>
          <JourneySearch hero from={from} to={to} onFromChange={onFromChange} onToChange={onToChange} />
        </div>

        <h2 className="absolute text-[16px] font-medium text-ink" style={{ left: 87, top: 651 }}>
          Popular journeys
        </h2>
        <ul className="absolute flex gap-[14px]" style={{ left: 85, top: 681 }} aria-label="Popular journeys">
          {journeys.map(({ from: f, to: t }) => (
            <li key={`${f}-${t}`}>
              <button
                type="button"
                onClick={() => {
                  onFromChange(f);
                  onToChange(t);
                }}
                aria-label={`Use ${f} to ${t}`}
                className="lg-glass lg-glass-interactive h-[40px] rounded-full !border-[#D3D8D4]/80 px-[18px] text-[16px] text-ink !shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_14px_rgba(30,52,40,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {f} <span aria-hidden="true">→</span> {t}
              </button>
            </li>
          ))}
        </ul>

        <p className="absolute flex items-center gap-[14px] text-[16px] text-ink" style={{ left: 87, top: 741 }}>
          <span aria-hidden="true" className="flex h-[24px] w-[24px] items-center justify-center rounded-full bg-[#1F4A33] text-white">
            <Compass size={14} strokeWidth={2} />
          </span>
          Routes, travel costs, permits and local insights.
        </p>

        <dl>
          {stats.map(({ value, label, detail, icon: Icon }, i) => (
            <div key={label} className="absolute flex flex-col" style={{ left: [115, 285, 457][i], top: 830, width: 150 }}>
              <dt className="order-3 mt-[3px] font-mono text-[11px] uppercase tracking-[0.24em] text-[#1F4A33]">{label}</dt>
              <dd className="order-1">
                <Icon size={30} strokeWidth={1.3} className="text-[#1F4A33]" aria-hidden="true" />
              </dd>
              <dd className={`order-2 mt-[4px] ${SERIF} text-[31px] font-semibold leading-[36px] tracking-[-0.02em] text-[#121614]`}>{value}</dd>
              <dd className={`order-4 mt-[9px] w-[132px] text-[12px] leading-[15px] ${MUTED}`}>{detail}</dd>
            </div>
          ))}
        </dl>
        <span aria-hidden="true" className="absolute w-px bg-[#D9DDD9]" style={{ left: 226, top: 830, height: 76 }} />
        <span aria-hidden="true" className="absolute w-px bg-[#D9DDD9]" style={{ left: 409, top: 830, height: 76 }} />
      </div>
    </div>
  );
}

