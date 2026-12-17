"use client";

import { useRef } from "react";
import Image from "next/image";
import { Leaf, MountainSnow, TreePine, type LucideIcon } from "lucide-react";
import { HERO_PHOTO } from "../photos";
import GlassCard from "./GlassCard";
import { useHeroMotion } from "./useHeroMotion";
import styles from "./heroRefined.module.css";

/**
 * Refined HeroScene (below xl): the same crop of the desktop canvas as
 * HeroScene, with the refined window, RHYE's grounding and the glass cards.
 * Parallax runs only with a mouse (small laptops and tablets with one);
 * on touch the picture is still and only the cards drift a few pixels.
 */

const CROP_X = 690;
const CROP_Y = 96;
const CROP_W = 650;
const CROP_H = 928;

type Var = React.CSSProperties & Record<`--${string}`, string | number>;

const CARDS: { lines: [string, string]; icon: LucideIcon; float: Var }[] = [
  { lines: ["Breathtaking", "landscapes"], icon: MountainSnow, float: { "--dur": "7.2s", "--delay": "-1.1s", "--fy": "-3px", "--fx": "0px" } },
  { lines: ["Authentic", "cultures"], icon: Leaf, float: { "--dur": "8.4s", "--delay": "-4.6s", "--fy": "-4px", "--fx": "0px" } },
  { lines: ["Unforgettable", "journeys"], icon: TreePine, float: { "--dur": "9.6s", "--delay": "-2.8s", "--fy": "-3px", "--fx": "0px" } },
];

const MASK = "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 86%, transparent)";

export default function HeroSceneRefined({ mascot }: { mascot?: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  useHeroMotion(root);

  return (
    <div ref={root}>
      <div className="relative w-full [container-type:inline-size]" style={{ aspectRatio: `${CROP_W} / ${CROP_H}` }}>
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: CROP_W,
            height: CROP_H,
            transform: `scale(tan(atan2(100cqw, ${CROP_W}px)))`,
            maskImage: MASK,
            maskComposite: "intersect",
            WebkitMaskImage: MASK,
            WebkitMaskComposite: "source-in",
          }}
        >
          <div className={`absolute ${styles.layer}`} style={{ left: -CROP_X - 6, top: -CROP_Y - 6, width: 1452, height: 1036, "--d": 2 } as Var}>
            <Image src="/hero/hero-hills.jpg" alt="" fill priority quality={90} sizes="(min-width: 1024px) 1500px, 230vw" className="object-cover" />
          </div>

          <div className={`absolute ${styles.layer}`} style={{ left: 790 - CROP_X, top: 130 - CROP_Y, width: 450, height: 712, "--d": 4 } as Var}>
            <div className={`absolute inset-0 ${styles.frame}`} style={{ borderRadius: "170px / 190px" }}>
              <div
                className={`absolute overflow-hidden bg-[#CFE0EA] ${styles.pane}`}
                style={{ left: 49, top: 37, right: 39, bottom: 30, borderRadius: "138px / 160px" }}
              >
                <div className={`absolute ${styles.layer}`} style={{ inset: -14, "--d": -5 } as Var}>
                  <Image
                    src={HERO_PHOTO.src}
                    alt="Green hills of the Dzükou Valley seen through an aircraft window"
                    fill
                    priority
                    quality={90}
                    sizes="(min-width: 1024px) 560px, 100vw"
                    className="object-cover object-[22%_50%]"
                  />
                </div>
                <div aria-hidden="true" className={`absolute inset-0 ${styles.paneGlare}`} />
                <div aria-hidden="true" className={`absolute inset-0 ${styles.paneDepth}`} />
              </div>
            </div>
          </div>

          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${styles.layer}`} style={{ "--d": 8 } as Var}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero/hero-rock-front.png" alt="" className="absolute max-w-none" style={{ left: 740 - CROP_X, top: 730 - CROP_Y, width: 560, height: 294 }} />
            {mascot && (
              <>
                <span className={`absolute ${styles.shadowAmbient}`} style={{ left: 1004 - CROP_X, top: 816 - CROP_Y, width: 210, height: 40 }} />
                <span className={`absolute ${styles.shadowContact}`} style={{ left: 1018 - CROP_X, top: 830 - CROP_Y, width: 80, height: 14 }} />
                <span className={`absolute ${styles.shadowContact}`} style={{ left: 1110 - CROP_X, top: 824 - CROP_Y, width: 74, height: 13 }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mascot} alt="" className={`absolute max-w-none ${styles.mascot}`} style={{ left: 962 - CROP_X, top: 487 - CROP_Y, height: 352, width: "auto" }} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Glass cards, under the picture */}
      <ul aria-hidden="true" className="relative mx-auto -mt-6 grid max-w-[520px] grid-cols-3 gap-2.5 px-5 sm:gap-3 sm:px-0">
        {CARDS.map(({ lines, icon: Icon, float }) => (
          <li key={lines[0]}>
            <div className={styles.float} style={float}>
              <GlassCard className={`${styles.glassLight} flex flex-col gap-3 rounded-[16px] px-3.5 pb-3.5 pt-4 text-ink sm:px-4`}>
                <Icon size={22} strokeWidth={1.4} className="relative z-[2] text-[#1F4A33]" />
                <span className="relative z-[2] text-[13px] leading-[17px] sm:text-[14px] sm:leading-[19px]">
                  {lines[0]}
                  <br />
                  {lines[1]}
                </span>
              </GlassCard>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
