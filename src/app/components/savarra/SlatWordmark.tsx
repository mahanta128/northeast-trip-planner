"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { slatCanvas, wordmarkTexture, type SlatLayer } from "./slat";

/** The homepage's line-drawn "RHINOTREK" wordmark (same renderer, font and colour), drawing in on load. */
export default function SlatWordmark() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let scene: { destroy(): void } | null = null;
    let tween: gsap.core.Tween | null = null;
    let cancelled = false;

    document.fonts.ready.then(() => {
      if (cancelled) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const geist = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim() || "system-ui";
      const cols = window.innerWidth >= 992 ? 240 : 150;
      const word: SlatLayer = {
        src: wordmarkTexture("RHINOTREK", geist, cols),
        rect: [0, 0, 1, 1],
        grid: [cols, 60],
        levels: reduce ? { blackPoint: 255, whitePoint: 0 } : { blackPoint: 256, whitePoint: 255 },
        fill: "#FAF9F5",
      };
      scene = slatCanvas(canvas, [word]);
      if (!reduce) tween = gsap.to(word.levels, { blackPoint: 255, whitePoint: 0, duration: 1.6, delay: 0.3, ease: "power3.out" });
    });

    return () => {
      cancelled = true;
      tween?.kill();
      scene?.destroy();
    };
  }, []);

  return (
    <span role="img" aria-label="Rhinotrek" style={{ position: "relative", display: "block", width: "min(68vw, 980px)", aspectRatio: "980 / 182", minHeight: 0 }}>
      <canvas
        ref={ref}
        style={{ position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", filter: "drop-shadow(0 3px 14px rgb(8 20 14 / 0.5))" }}
      />
    </span>
  );
}
