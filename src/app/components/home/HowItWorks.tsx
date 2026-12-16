import Image from "next/image";
import { RIDGE_PHOTO, ROAD_PHOTO, ZIRO_PHOTO, type Photo } from "./photos";

/**
 * "How Rhinotrek works": one section in place of the earlier "How it works"
 * and "About Rhinotrek" pair, which made the same three points twice.
 */
const POINTS: { num: string; label: string; body: string; photo: Photo }[] = [
  {
    num: "01",
    label: "Realistic routes",
    body: "No impossible itineraries. Every route follows real Northeast travel patterns: road conditions, monsoon cuts, shared transport and actual journey times.",
    photo: ROAD_PHOTO,
  },
  {
    num: "02",
    label: "Permits and local knowledge",
    body: "Inner-line and restricted-area permits, seasonal caveats and road closures are part of every plan, not an afterthought.",
    photo: RIDGE_PHOTO,
  },
  {
    num: "03",
    label: "Honest budgets",
    body: "Trips matched to what you actually want to spend, with per-person estimates across transport, stays and food.",
    photo: ZIRO_PHOTO,
  },
];

export default function HowItWorks() {
  return (
    <section id="about" aria-labelledby="how-heading" className="bg-surface-alt scroll-mt-6">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12 py-20 sm:py-24">
        <div className="max-w-3xl">
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-brand">How Rhinotrek works</p>
          <h2 id="how-heading" className="mt-3 text-[2rem] sm:text-[2.6rem] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
            No impossible itineraries.
          </h2>
          <p className="mt-5 text-[1.05rem] leading-[1.75] text-ink-muted">
            Northeast India is genuinely different. Roads close with three days of rain. Permits take 48 hours. Festivals shift the entire logistics of a region. Most travel tools treat it like any other destination — we don&apos;t.
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-5">
          {POINTS.map(({ num, label, body, photo }) => (
            <li key={label} className="group overflow-hidden rounded-3xl border border-line bg-surface">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-white backdrop-blur-md">
                  {photo.place}
                </span>
              </div>
              <div className="p-6 sm:p-7">
                <span className="font-mono text-[12px] font-medium text-brand">{num}</span>
                <h3 className="mt-2 text-[1.1rem] font-bold text-ink">{label}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-12 text-[13px] text-ink-muted">
          Rhinotrek is a small independent tool. No sponsored listings. No paid placements.
        </p>
      </div>
    </section>
  );
}
