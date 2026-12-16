import Image from "next/image";
import { HERO_PHOTO } from "./photos";

/**
 * An aircraft window looking out over the Dzükou Valley, with RHYE standing
 * on the sill.
 * Purely decorative apart from the photo's alt text.
 */
export default function WindowView({ mascot }: { mascot?: string | null }) {
  return (
    <div className="relative mx-auto w-full max-w-[230px] sm:max-w-[300px] lg:max-w-none">
      {/* The window: outer frame, then the pane with the view and the blind. */}
      <div className="relative mx-auto aspect-[440/680] w-full rounded-[50%/32%] bg-[#FBFCFD] shadow-[0_40px_80px_rgba(30,52,70,0.18),inset_0_-10px_24px_rgba(160,176,190,0.35),inset_0_8px_18px_rgba(255,255,255,0.9)] lg:mr-0 lg:w-[min(440px,82%)]">
        <div className="absolute inset-[6.8%_10.5%] overflow-hidden rounded-[50%/30%] bg-[#CFE0EA] shadow-[inset_0_0_0_6px_#E4EBF1]">
          <Image
            src={HERO_PHOTO.src}
            alt="Green hills of the Dzükou Valley seen through an aircraft window"
            fill
            priority
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 240px, 190px"
            className="object-cover object-[38%_55%]"
          />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[20%] border-b border-[#D5DDE3] bg-[#EEF2F5] shadow-[0_6px_14px_rgba(0,0,0,0.10)]" />
          <div aria-hidden="true" className="absolute left-1/2 top-[18%] h-2 w-11 -translate-x-1/2 rounded bg-[#CBD4DB]" />
          <div aria-hidden="true" className="absolute inset-0 rounded-[50%/30%] shadow-[inset_0_0_0_2px_rgba(150,190,230,0.55),inset_0_0_26px_rgba(150,190,230,0.45)]" />
        </div>
        <div aria-hidden="true" className="absolute inset-x-[16%] bottom-[5%] h-[4.4%] rounded-b-[50%] bg-[#E3EAF0]" />

        {mascot && (
          // RHYE standing on the sill. Swap for a seated render when there is one.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mascot}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[6.5%] left-[38%] h-[54%] w-auto drop-shadow-[0_18px_18px_rgba(20,35,28,0.28)]"
          />
        )}
      </div>

      <p className="-mx-12 mt-4 whitespace-nowrap text-center font-mono text-[11px] lg:mx-0 lg:text-right uppercase tracking-[0.1em] text-[#4F5A54]">{HERO_PHOTO.place}</p>
    </div>
  );
}
