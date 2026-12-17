"use client";

import { useRef } from "react";
import Image from "next/image";
import { Compass, Leaf, MountainSnow, TreePine, type LucideIcon } from "lucide-react";
import JourneySearch from "../JourneySearch";
import { HERO_PHOTO } from "../photos";
import GlassCard from "./GlassCard";
import { useHeroMotion } from "./useHeroMotion";
import styles from "./heroRefined.module.css";

/**
 * Refined desktop hero (xl and up). Same 1440 × 1024 canvas, copy, search
 * and positions as HeroDesktop; what changes is depth and material:
 *
 * Parallax layers, far to near (horizontal travel; vertical is half):
 * misty hills 2px, window frame 4px, the view inside the window 5px the
 * other way (so it reads as further away), rock + RHYE 8px, glass cards
 * 8–10px. The most any layer moves is about 11px, at a window corner. The
 * headline, search, journeys and stats never move.
 *
 * hero-hills.jpg is one flattened picture (sky, clouds and mountains
 * together), so the sky and the distant hills can't move separately
 * without new layered artwork.
 */

const SERIF = "[font-family:var(--font-serif-display),Georgia,serif]";
const MUTED = "text-[#5F6862]";

type Var = React.CSSProperties & Record<`--${string}`, string | number>;

const CARDS: { lines: [string, string]; icon: LucideIcon; box: Var; rotate: string; float: Var }[] = [
  { lines: ["Breathtaking", "landscapes"], icon: MountainSnow, rotate: "-4.5deg",
    box: { left: 1219, top: 386, width: 164, height: 130, "--d": 9 },
    float: { "--dur": "7.2s", "--delay": "-1.1s", "--fy": "-4px", "--fx": "0.8px" } },
  { lines: ["Authentic", "cultures"], icon: Leaf, rotate: "-2deg",
    box: { left: 1255, top: 524, width: 143, height: 126, "--d": 10 },
    float: { "--dur": "8.4s", "--delay": "-4.6s", "--fy": "-3px", "--fx": "-0.6px" } },
  { lines: ["Unforgettable", "journeys"], icon: TreePine, rotate: "3.5deg",
    box: { left: 1267, top: 660, width: 150, height: 120, "--d": 8 },
    float: { "--dur": "9.6s", "--delay": "-2.8s", "--fy": "-5px", "--fx": "0.5px" } },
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

export default function HeroDesktopRefined({ mascot, from, to, onFromChange, onToChange, journeys, stats }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useHeroMotion(root);

  return (
    <div ref={root} className="relative hidden xl:block" style={{ height: "calc(1024 * 100cqw / 1440)" }}>
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: 1440, height: 1024, transform: "scale(tan(atan2(100cqw, 1440px)))" }}
      >
        {/* Misty hills: 6px of bleed so the 3px travel never shows an edge */}
        <div className={`absolute ${styles.layer}`} style={{ inset: -6, "--d": 2 } as Var}>
          <Image src="/hero/hero-hills.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        </div>

        {/* The window: moulded frame, recess, then the pane with the view */}
        <div className={`absolute ${styles.layer}`} style={{ left: 790, top: 130, width: 450, height: 712, "--d": 4 } as Var}>
          <div className={`absolute inset-0 ${styles.frame}`} style={{ borderRadius: "170px / 190px" }}>
            <div
              className={`absolute overflow-hidden bg-[#CFE0EA] ${styles.pane}`}
              style={{ left: 49, top: 37, right: 39, bottom: 30, borderRadius: "138px / 160px" }}
            >
              {/* The view sits deeper than the frame: it travels the other way */}
              <div className={`absolute ${styles.layer}`} style={{ inset: -14, "--d": -5 } as Var}>
                <Image
                  src={HERO_PHOTO.src}
                  alt="Green hills of the Dzükou Valley seen through an aircraft window"
                  fill
                  priority
                  quality={90}
                  sizes="(min-width: 1280px) 62vw, 1px"
                  className="object-cover object-[22%_50%]"
                />
              </div>
              <div aria-hidden="true" className={`absolute inset-0 ${styles.paneGlare}`} />
              <div aria-hidden="true" className={`absolute inset-0 ${styles.paneDepth}`} />
            </div>
          </div>
        </div>

        {/* Foreground: rock, RHYE's shadows, RHYE */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${styles.layer}`} style={{ "--d": 8 } as Var}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/hero-rock-front.png" alt="" className="absolute max-w-none" style={{ left: 740, top: 730, width: 560, height: 294 }} />
          {mascot && (
            <>
              <span className={`absolute ${styles.shadowAmbient}`} style={{ left: 1004, top: 816, width: 210, height: 40 }} />
              <span className={`absolute ${styles.shadowContact}`} style={{ left: 1018, top: 830, width: 80, height: 14 }} />
              <span className={`absolute ${styles.shadowContact}`} style={{ left: 1110, top: 824, width: 74, height: 13 }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mascot} alt="" className={`absolute max-w-none ${styles.mascot}`} style={{ left: 962, top: 487, height: 352, width: "auto" }} />
            </>
          )}
        </div>

        {/* Liquid Glass cards: parallax slot › ambient float › glass with tilt */}
        <ul aria-hidden="true">
          {CARDS.map(({ lines, icon: Icon, box, rotate, float }) => (
            <li key={lines[0]} className={`absolute ${styles.layer}`} style={box}>
              <div className={styles.float} style={float}>
                <GlassCard
                  className="flex flex-col justify-between rounded-[16px] px-[18px] pb-[20px] pt-[22px] text-white"
                  style={{ rotate }}
                >
                  <Icon size={30} strokeWidth={1.3} className={styles.glassLabel} />
                  <span className={`text-[16px] leading-[21px] ${styles.glassLabel}`}>
                    {lines[0]}
                    <br />
                    {lines[1]}
                  </span>
                </GlassCard>
              </div>
            </li>
          ))}
        </ul>

        {/* Left column: stationary */}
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
          <JourneySearch hero refined from={from} to={to} onFromChange={onFromChange} onToChange={onToChange} />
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
