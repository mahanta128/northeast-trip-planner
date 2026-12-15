import Image from "next/image";
import { HERO_PHOTO } from "./photos";

/**
 * An aircraft window looking out over the Dzükou Valley, with RHYE standing
 * on the sill and a sample train ticket floating against the frame.
 * Purely decorative apart from the photo's alt text.
 */
export default function WindowView({ mascot }: { mascot?: string | null }) {
  return (
    <div className="relative mx-auto w-full max-w-[460px] lg:max-w-none">
      {/* The window: outer frame, then the pane with the view and the blind. */}
      <div className="relative ml-auto aspect-[440/680] w-[78%] rounded-[50%/32%] bg-[#FBFCFD] shadow-[0_40px_80px_rgba(30,52,70,0.18),inset_0_-10px_24px_rgba(160,176,190,0.35),inset_0_8px_18px_rgba(255,255,255,0.9)] sm:w-[72%] lg:w-[min(440px,82%)]">
        <div className="absolute inset-[6.8%_10.5%] overflow-hidden rounded-[50%/30%] bg-[#CFE0EA] shadow-[inset_0_0_0_6px_#E4EBF1]">
          <Image
            src={HERO_PHOTO.src}
            alt="Green hills of the Dzükou Valley seen through an aircraft window"
            fill
            priority
            sizes="(min-width: 1024px) 360px, 70vw"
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

      {/* A sample ticket, as drawn in the Explorer's Trains section. */}
      <div
        aria-hidden="true"
        className="absolute bottom-[10%] left-0 hidden w-[300px] rounded-[22px] bg-white px-5 py-4 shadow-[0_24px_50px_rgba(26,45,34,0.16)] sm:block lg:hidden xl:block xl:left-0 xl:bottom-[18%]"
      >
        <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Sample train · Bengaluru to Guwahati</p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-[26px] font-bold leading-none tracking-[-0.03em] text-ink">SMVB</p>
            <p className="mt-1.5 font-mono text-[13px] text-ink">03:30</p>
          </div>
          <div className="flex-1 pb-5 text-center">
            <p className="font-mono text-[11px] text-ink-muted">49h 10m</p>
            <div className="mt-1.5 border-t border-dashed border-[#B8C4B4]" />
          </div>
          <div className="text-right">
            <p className="text-[26px] font-bold leading-none tracking-[-0.03em] text-ink">GHY</p>
            <p className="mt-1.5 font-mono text-[13px] text-ink">
              04:40 <span className="text-brand">+2</span>
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#D3DAD0] pt-3">
          <p className="text-[12.5px] text-ink-muted">Timetables, fares and permits</p>
          <p className="-rotate-6 rounded-md border-2 border-[#A65A2A] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A65A2A]">
            ILP needed
          </p>
        </div>
      </div>

      <p className="mt-4 text-right font-mono text-[11px] uppercase tracking-[0.14em] text-[#4F5A54]">{HERO_PHOTO.place}</p>
    </div>
  );
}
