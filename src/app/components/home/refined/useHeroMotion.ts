"use client";

import { useEffect, type RefObject } from "react";

/**
 * Motion for the refined hero.
 *
 * Pointer parallax: writes --px and --py (each -1…1, eased toward the
 * pointer) on the root element; layers read them in CSS (see
 * heroRefined.module.css › .layer). One requestAnimationFrame loop runs
 * only while the values are still moving, then stops.
 *
 * Mouse and trackpad only: touch and pen never move the layers, and
 * Reduce Motion turns it off. Outside the viewport the root gets
 * data-inview="false", which stops listening and pauses the cards'
 * ambient float.
 */
export function useHeroMotion(ref: RefObject<HTMLElement | null>, { parallax = true } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, inView = true;

    const write = () => {
      el.style.setProperty("--px", x.toFixed(4));
      el.style.setProperty("--py", y.toFixed(4));
    };
    const tick = () => {
      x += (tx - x) * 0.075;
      y += (ty - y) * 0.075;
      if (Math.abs(tx - x) < 0.0008 && Math.abs(ty - y) < 0.0008) {
        x = tx; y = ty; write(); raf = 0; return;
      }
      write();
      raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const onMove = (e: PointerEvent) => {
      if (!parallax || !inView || e.pointerType !== "mouse" || !fine.matches || reduce.matches) return;
      const r = el.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      kick();
    };
    const settle = () => { tx = 0; ty = 0; kick(); };
    const onReduce = () => { if (reduce.matches) { tx = ty = x = y = 0; write(); } };

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      el.dataset.inview = inView ? "true" : "false";
      if (!inView) settle();
    });
    io.observe(el);

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", settle);
    reduce.addEventListener("change", onReduce);
    return () => {
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", settle);
      reduce.removeEventListener("change", onReduce);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, parallax]);
}
