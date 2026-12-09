import { InlineIcon } from "../ui/Icon";

/** "About Rhinotrek" — copy carried over unchanged from the previous homepage, restyled. */
const CARDS = [
  {
    icon: "road",
    label: "Route Intelligence",
    body: "Every route is verified against real road conditions — closures, monsoon cuts, and alternative tracks included.",
  },
  {
    icon: "permit",
    label: "Permit Logic",
    body: "Inner-line and restricted-area requirements are updated each season so you never arrive unprepared.",
  },
  {
    icon: "wallet",
    label: "Budget Reality",
    body: "Cost estimates come from travellers who have actually been — not generic platform averages.",
  },
];

export default function AboutRhinotrek() {
  return (
    <section id="about" aria-labelledby="about-heading" className="bg-surface scroll-mt-6">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12 py-20 sm:py-24">
        <div className="max-w-3xl">
          <p className="text-[13px] font-medium text-brand">About Rhinotrek</p>
          <h2 id="about-heading" className="mt-3 text-[1.9rem] sm:text-[2.4rem] font-bold leading-[1.12] tracking-[-0.025em] text-ink">
            Reality-based itineraries with weather, permits, road intelligence and local travel knowledge.
          </h2>
          <p className="mt-5 text-[1.05rem] leading-[1.75] text-ink-muted">
            Northeast India is genuinely different. Roads close with three days of rain. Permits take 48 hours. Festivals shift the entire logistics of a region. Most travel tools treat it like any other destination — we don&apos;t.
          </p>
        </div>

        <ul className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          {CARDS.map((card) => (
            <li key={card.label} className="rounded-3xl border border-line bg-surface p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage">
                <InlineIcon name={card.icon} size={18} strokeWidth={1.7} color="#245438" />
              </div>
              <h3 className="mt-5 text-[1rem] font-bold text-ink">{card.label}</h3>
              <p className="mt-2 text-[14.5px] leading-[1.7] text-ink-muted">{card.body}</p>
            </li>
          ))}
        </ul>

        <p className="mt-12 text-[13px] text-ink-muted">
          Rhinotrek is a small independent tool. No sponsored listings. No paid placements.
        </p>
      </div>
    </section>
  );
}
