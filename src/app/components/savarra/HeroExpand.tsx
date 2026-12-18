"use client";

import { useEffect, useRef } from "react";
import ScrollExpand from "./PhoneAwareScrollExpand";
import SlatWordmark from "./SlatWordmark";
import s from "./savarra.module.css";

/** Scroll length of the expansion, in screen heights (ScrollExpand's scrollDistance). */
const SPAN = 1.2;

/**
 * Homepage opening: the Dzükou photo as a card on a black stage with the slat
 * "RHINOTREK" wordmark (React Bits ScrollExpand). As it reaches full bleed the
 * hero below is already pinned underneath (see .heroAfterExpand), and this
 * layer fades out onto it.
 */
export default function HeroExpand({ src }: { src: string }) {
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (window.innerHeight * SPAN)));
      const t = Math.min(1, Math.max(0, (p - 0.9) / 0.1));
      el.style.opacity = `${1 - t * t * (3 - 2 * t)}`;
      el.style.visibility = p >= 1 ? "hidden" : "visible";
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={wrap} className={s.expand}>
      <ScrollExpand
        className={s.expandDark}
        src={src}
        title={<SlatWordmark />}
        scrollHint="Scroll"
        scrollDistance={SPAN}
        holdDistance={0}
        useWindowScroll
      />
    </div>
  );
}
