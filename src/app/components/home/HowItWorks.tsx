/** "How Rhinotrek works" — copy carried over unchanged from the previous homepage, restyled. */
const POINTS = [
  {
    num: "01",
    label: "Realistic Routes",
    desc: "No impossible itineraries. Every route follows real Northeast travel patterns — road conditions, shared transport and actual journey times.",
  },
  {
    num: "02",
    label: "Local Intelligence",
    desc: "Seasonal caveats, permit requirements and road closures are baked into every plan — not mentioned as an afterthought.",
  },
  {
    num: "03",
    label: "Budget Transparency",
    desc: "Trips matched to what you actually want to spend, with honest per-person estimates across transport, stays and food.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="bg-surface-alt scroll-mt-6">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12 py-20 sm:py-24">
        <p className="text-[13px] font-medium text-brand">How Rhinotrek works</p>
        <h2 id="how-heading" className="mt-3 text-[2rem] sm:text-[2.6rem] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
          No impossible itineraries.
        </h2>
        <p className="mt-3 max-w-lg text-[1.05rem] text-ink-muted">Real routes. Real conditions. Better trips.</p>

        <ol className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
          {POINTS.map(({ num, label, desc }) => (
            <li key={label} className="border-t border-line pt-6">
              <span className="text-[13px] font-semibold text-brand">{num}</span>
              <h3 className="mt-3 text-[1.1rem] font-bold text-ink">{label}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
