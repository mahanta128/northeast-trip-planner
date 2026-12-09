import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import NortheastMap from "./NortheastMap";

/**
 * Right-hand hero composition: RHYE standing beside the Northeast map.
 * The map is the larger element; RHYE is ~60% of the map's height.
 *
 * RHYE ASSET: drop the final transparent mascot render at
 *   public/rhye/rhye-mascot.webp   (or .png)
 * — standing pose, transparent background, ~1000px tall. It is picked up
 * automatically on the next build/dev reload; until then a clearly
 * labelled placeholder is shown.
 */
const MASCOT_CANDIDATES = ["rhye-mascot.webp", "rhye-mascot.png"];

function findMascot(): string | null {
  for (const file of MASCOT_CANDIDATES) {
    if (fs.existsSync(path.join(process.cwd(), "public", "rhye", file))) return `/rhye/${file}`;
  }
  return null;
}

export default function HeroIllustration() {
  const mascot = findMascot();

  return (
    // Wrapper aspect 5:4. Map: right-aligned, 80% wide (≈71% of wrapper height).
    // Mascot: bottom-left, 53% of wrapper height ≈ 60% of the map's height.
    <div className="relative w-full aspect-[5/4]">
      {/* Soft hills on the ground line */}
      <svg aria-hidden="true" viewBox="0 0 500 80" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[18%] w-full">
        <path d="M0 80 L0 58 Q60 30 120 52 Q190 22 260 50 Q330 26 400 48 Q450 36 500 50 L500 80 Z" fill="#EEF3EA" />
        <path d="M0 80 L0 68 Q120 52 250 66 Q380 54 500 66 L500 80 Z" fill="#F4F7F1" />
      </svg>

      {/* Faint journey arc */}
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute left-[14%] top-[6%] h-[40%] w-[36%] overflow-visible">
        <path d="M2 98 Q20 8 98 4" fill="none" stroke="#C9D3C5" strokeWidth="0.7" strokeDasharray="2.5 2.5" vectorEffect="non-scaling-stroke" />
      </svg>

      <NortheastMap className="absolute right-0 top-0 w-[80%] h-auto" />

      <div className="absolute bottom-[5%] left-[1%] h-[53%] aspect-[3/4]">
        {mascot ? (
          <Image
            src={mascot}
            alt="RHYE, Rhinotrek's rhino travel companion"
            fill
            sizes="(min-width: 1024px) 220px, 40vw"
            className="object-contain object-bottom"
            priority
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-[#B9C8B3] bg-surface/80 px-3 text-center"
            data-placeholder="rhye-mascot"
          >
            <span className="text-[13px] font-semibold text-brand">RHYE mascot</span>
            <span className="mt-1 text-[11px] leading-snug text-ink-muted">
              Asset pending
              <br />
              public/rhye/rhye-mascot.webp
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
