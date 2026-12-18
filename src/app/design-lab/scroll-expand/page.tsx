import type { Metadata } from "next";
import ScrollExpand from "../../components/savarra/PhoneAwareScrollExpand";
import s from "./lab.module.css";
import SlatWordmark from "../../components/savarra/SlatWordmark";

export const metadata: Metadata = {
  title: "Design lab · ScrollExpand (React Bits)",
  robots: { index: false, follow: false },
};

const SERIF = "[font-family:var(--font-serif-display),Georgia,serif]";

/**
 * Test of the React Bits <ScrollExpand /> component: a rounded media frame
 * that grows to full bleed as you scroll. Two cases from the docs:
 * window scroll (full page) and a self-contained 520px scroller.
 * Not linked from the site, not indexed.
 */
export default function ScrollExpandLab() {
  return (
    <div className={`${s.lab} min-h-screen w-full overflow-x-clip bg-surface-alt text-ink`}>

      {/* 1 · Window scroll: the frame pins and expands as the page scrolls. */}
      <ScrollExpand
        className={s.dark}
        src="/photos/dzukou-valley.jpg"
        alt="Green hills of the Dzükou Valley under cloud"
        title={<SlatWordmark />}
        scrollHint="Scroll"
        useWindowScroll
      >
        <h2 className={`${SERIF} text-[clamp(2rem,5vw,4rem)] font-[630] leading-[1.05] tracking-[-0.03em] text-white`}>
          Every valley, every road
        </h2>
        <p className="mt-4 max-w-xl text-[1.1rem] leading-[1.6] text-white/90">
          The frame opens up as you scroll and hands the whole stage to the Northeast.
        </p>
      </ScrollExpand>

      <header className="mx-auto max-w-[1280px] px-5 pb-4 pt-20 sm:px-8 lg:px-12">
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-brand">Design lab · React Bits</p>
        <h1 className={`${SERIF} mt-3 text-[2.4rem] font-[630] leading-[1.08] tracking-[-0.03em]`}>ScrollExpand</h1>
        <p className="mt-3 max-w-xl text-ink-muted">Above: the frame opens to full bleed as you scroll, from a black stage. Below: the same component in its own scroll box.</p>
      </header>

      {/* 2 · Contained: its own 520px scroll area (scroll inside the box). */}
      <section className="mx-auto max-w-[1280px] px-5 py-20 sm:px-8 lg:px-12">
        <p className="mb-4 text-[13px] text-ink-muted">Contained version: scroll inside the box.</p>
        <div className="overflow-hidden rounded-[20px]" style={{ height: 520 }}>
          <ScrollExpand src="/photos/meghalaya-cherrapunji-mist.jpg" alt="Mist over the hills of Meghalaya" title="Meghalaya" mediaZoom={1.35} />
        </div>
      </section>

      <p className="mx-auto max-w-[1280px] px-5 pb-12 text-[12px] text-ink-muted sm:px-8 lg:px-12">
        Photos: Dzükou Valley (Unsplash License) · Meghalaya, Arkadeep Bhattacharya (CC BY-SA 4.0).
      </p>
    </div>
  );
}
