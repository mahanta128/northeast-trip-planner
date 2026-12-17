import Image from "next/image";
import { ARUNACHAL_PHOTO, ASSAM_PHOTO, MEGHALAYA_PHOTO, type Photo } from "./photos";

const SERIF = "[font-family:var(--font-serif-display),Georgia,serif]";

/**
 * "How Rhinotrek works": three photo cards, one per state, each making one
 * true claim about how plans are built.
 */
const POINTS: { num: string; label: string; body: string; photo: Photo }[] = [
  {
    num: "01",
    label: "Go beyond the usual",
    body: "Routes shaped by how the Northeast really moves: road conditions, monsoon cuts, shared taxis and true journey times.",
    photo: MEGHALAYA_PHOTO,
  },
  {
    num: "02",
    label: "Know before you go",
    body: "Inner-line and protected-area permits, seasonal caveats and road closures are built into every plan, not left as an afterthought.",
    photo: ARUNACHAL_PHOTO,
  },
  {
    num: "03",
    label: "Travel at your own pace",
    body: "Plans matched to what you want to spend, with per-person estimates for transport, stays and food.",
    photo: ASSAM_PHOTO,
  },
];

/** cards={false}: intro only (design-lab preview of the photo gallery that would follow it). */
export default function HowItWorks({ cards = true }: { cards?: boolean }) {
  return (
    <section id="about" aria-labelledby="how-heading" className="bg-surface-alt scroll-mt-6">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12 py-20 sm:py-24">
        <div className="max-w-3xl">
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-brand">How Rhinotrek works</p>
          <h2 id="how-heading" className={`${SERIF} mt-3 text-[2.1rem] sm:text-[2.75rem] font-[630] leading-[1.08] tracking-[-0.03em] text-ink`}>
            No impossible itineraries.
          </h2>
          <p className="mt-5 text-[1.05rem] leading-[1.75] text-ink-muted">
            Northeast India is genuinely different. Roads close with three days of rain. Permits take 48 hours. Festivals shift the entire logistics of a region. Most travel tools treat it like any other destination — we don&apos;t.
          </p>
        </div>

        {cards && (<>
        <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-6">
          {POINTS.map(({ num, label, body, photo }) => (
            <li
              key={label}
              className="group overflow-hidden rounded-[22px] border border-[#E3E5E1] bg-white shadow-[0_1px_2px_rgba(20,30,24,0.04),0_8px_24px_-12px_rgba(20,30,24,0.10)]"
            >
              <div className="relative aspect-[3/2] overflow-hidden">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  quality={90}
                  sizes="(min-width: 1280px) 400px, (min-width: 768px) 33vw, 100vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-3.5 left-3.5 rounded-full bg-black/45 px-3 py-1.5 font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-white backdrop-blur-md">
                  {photo.place}
                </span>
              </div>
              <div className="px-6 pb-8 pt-7 sm:px-7">
                <span className="font-mono text-[12px] font-medium text-brand">{num}</span>
                <h3 className={`${SERIF} mt-3 text-[1.55rem] font-[600] leading-[1.15] tracking-[-0.02em] text-ink`}>{label}</h3>
                <p className="mt-3 text-[15.5px] leading-[1.6] text-ink-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-12 text-[13px] text-ink-muted">
          Rhinotrek is a small independent tool. No sponsored listings. No paid placements.
        </p>
        </>)}
      </div>
    </section>
  );
}
