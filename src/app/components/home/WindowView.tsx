import Image from "next/image";
import { HERO_PHOTO } from "./photos";

/**
 * Phones, tablets and small laptops: an aircraft window looking out over
 * the Dzükou Valley, with RHYE standing in front of it (contour lines behind
 * it from lg up). The desktop hero has its own window (HeroDesktop).
 */
export default function WindowView({ mascot }: { mascot?: string | null }) {
  return (
    <div className="relative mx-auto w-full max-w-[240px] sm:max-w-[320px] lg:max-w-none">
      {/* Contour lines behind the window */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 700"
        className="pointer-events-none absolute -left-[18%] -top-[8%] hidden h-[115%] w-[130%] text-[#C9D3CF] lg:block"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      >
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path
            key={i}
            d={`M${40 + i * 14} ${120 + i * 26} C ${160 + i * 10} ${40 + i * 18}, ${340 - i * 8} ${70 + i * 22}, ${560 - i * 12} ${30 + i * 30}`}
            opacity={0.9 - i * 0.1}
          />
        ))}
      </svg>

      <div className="relative mx-auto w-full lg:mr-[6%] lg:w-[min(420px,86%)]">
        {/* The window: thick moulded frame, then the pane with the view and the blind. */}
        <div className="relative aspect-[440/640] w-full rounded-[46%/30%] bg-[#FDFEFE] shadow-[0_50px_90px_rgba(30,52,70,0.16),inset_0_-14px_30px_rgba(160,176,190,0.30),inset_0_10px_20px_rgba(255,255,255,0.95)]">
          <div className="absolute inset-[7.5%_12%] overflow-hidden rounded-[46%/28%] bg-[#CFE0EA] shadow-[inset_0_0_0_5px_#E6ECF0]">
            <Image
              src={HERO_PHOTO.src}
              alt="Green hills of the Dzükou Valley seen through an aircraft window"
              fill
              priority
              quality={90}
              sizes="(min-width: 1024px) 640px, (min-width: 640px) 460px, 360px"
              className="object-cover object-[25%_50%]"
            />
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[9%] border-b border-[#D5DDE3] bg-gradient-to-b from-[#F4F7F9] to-[#E6ECF0] shadow-[0_6px_14px_rgba(0,0,0,0.10)]" />
            <div aria-hidden="true" className="absolute inset-0 rounded-[46%/28%] shadow-[inset_0_0_30px_rgba(255,255,255,0.35)]" />
          </div>
        </div>

        {mascot && (
          // RHYE in front of the window, overlapping its lower right edge.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mascot}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[5%] -right-[14%] h-[60%] w-auto drop-shadow-[0_24px_22px_rgba(20,35,28,0.30)] lg:-right-[20%] lg:h-[56%]"
          />
        )}
      </div>

      <p className="-mx-12 mt-6 whitespace-nowrap text-center font-mono text-[11px] uppercase tracking-[0.1em] text-[#4F5A54]">{HERO_PHOTO.place}</p>
    </div>
  );
}
