import Image from "next/image";
import { Leaf, MountainSnow, TreePine, type LucideIcon } from "lucide-react";
import { HERO_PHOTO } from "./photos";

/**
 * Phones, tablets and small laptops: the right-hand part of the desktop hero
 * (misty hills, the window over the Dzükou Valley, the rock and RHYE), cut
 * from the same 1440 × 1024 canvas and scaled to the container width.
 *
 * The crop is CROP_W × CROP_H canvas units starting at (CROP_X, CROP_Y), so
 * every position below is the desktop position minus that offset.
 * tan(atan2(100cqw, CROP_W px)) is the unitless ratio "container width / crop
 * width". The three cards sit underneath at normal size so their text stays
 * readable rather than being scaled down with the picture.
 */

const CROP_X = 690;
const CROP_Y = 96;
const CROP_W = 650;
const CROP_H = 928;

const CARDS: { lines: [string, string]; icon: LucideIcon }[] = [
  { lines: ["Breathtaking", "landscapes"], icon: MountainSnow },
  { lines: ["Authentic", "cultures"], icon: Leaf },
  { lines: ["Unforgettable", "journeys"], icon: TreePine },
];

export default function HeroScene({ mascot }: { mascot?: string | null }) {
  return (
    <div>
      <div
        className="relative w-full [container-type:inline-size]"
        style={{ aspectRatio: `${CROP_W} / ${CROP_H}` }}
      >
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: CROP_W,
            height: CROP_H,
            transform: `scale(tan(atan2(100cqw, ${CROP_W}px)))`,
            // Soften the crop's side and bottom edges into the page's mist.
            maskImage:
              "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 86%, transparent)",
            maskComposite: "intersect",
            WebkitMaskImage:
              "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 86%, transparent)",
            WebkitMaskComposite: "source-in",
          }}
        >
          {/* Misty hills: the full desktop background, shifted so the crop shows */}
          <div className="absolute" style={{ left: -CROP_X, top: -CROP_Y, width: 1440, height: 1024 }}>
            <Image src="/hero/hero-hills.jpg" alt="" fill priority quality={90} sizes="(min-width: 1024px) 1500px, 230vw" className="object-cover" />
          </div>

          {/* The window: moulded frame, then the pane with the view */}
          <div
            className="absolute bg-white/85 shadow-[0_40px_80px_rgba(30,52,70,0.18),inset_0_-16px_34px_rgba(150,168,184,0.35),inset_0_12px_22px_rgba(255,255,255,0.95),inset_0_0_0_1px_rgba(255,255,255,0.9)]"
            style={{ left: 790 - CROP_X, top: 130 - CROP_Y, width: 450, height: 712, borderRadius: "170px / 190px" }}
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
                sizes="(min-width: 1024px) 560px, 100vw"
                className="object-cover object-[22%_50%]"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent" />
              <div aria-hidden="true" className="absolute inset-0 shadow-[inset_0_0_26px_rgba(255,255,255,0.45)]" style={{ borderRadius: "inherit" }} />
            </div>
          </div>

          {/* Rock and plants in front of the window's lower edge */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/hero/hero-rock-front.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute max-w-none"
            style={{ left: 740 - CROP_X, top: 730 - CROP_Y, width: 560, height: 294 }}
          />

          {mascot && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mascot}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute max-w-none drop-shadow-[0_18px_16px_rgba(20,35,28,0.35)]"
              style={{ left: 962 - CROP_X, top: 487 - CROP_Y, height: 352, width: "auto" }}
            />
          )}
        </div>
      </div>

      {/* Glass cards, under the picture */}
      <ul aria-hidden="true" className="relative mx-auto -mt-6 grid max-w-[520px] grid-cols-3 gap-2.5 px-5 sm:gap-3 sm:px-0">
        {CARDS.map(({ lines, icon: Icon }) => (
          <li key={lines[0]} className="lg-glass flex flex-col gap-3 rounded-[16px] px-3.5 pb-3.5 pt-4 text-ink sm:px-4">
            <Icon size={22} strokeWidth={1.4} className="text-[#1F4A33]" />
            <span className="text-[13px] leading-[17px] sm:text-[14px] sm:leading-[19px]">
              {lines[0]}
              <br />
              {lines[1]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
