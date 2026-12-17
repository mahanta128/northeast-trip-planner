"use client";

import { useCallback, useId, useRef, useState } from "react";
import type { ExplorerSection } from "@/lib/explorer/journey";
import s from "./navIcons.module.css";

/**
 * Rhinotrek's Explorer section icons: a 24-unit outline family with round
 * caps and joins, drawn in currentColor. Each rests in a recognisable pose
 * and plays one short animation (700–1,200 ms) when `play` changes, then
 * returns to rest. Nothing loops. Reduced motion shows the resting pose only.
 */
export default function AnimatedNavIcon({
  name, play = 0, size = 26, active = false,
}: {
  name: ExplorerSection;
  /** Increment to play the animation once. 0 = resting. */
  play?: number;
  size?: number;
  active?: boolean;
}) {
  const clipId = `rt-sky${useId().replace(/:/g, "")}`;
  return (
    <svg
      // A new key remounts the drawing, which restarts its CSS animations from the first frame.
      key={play}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.8 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`${s.icon} ${play > 0 ? s.play : ""}`}
    >
      {GLYPHS[name](clipId)}
    </svg>
  );
}

/**
 * Play-once triggers for a nav button: hover with a mouse, keyboard focus,
 * and becoming selected. Triggers that land while an animation is still
 * running are ignored, so a tap (pointer + selection) plays it once.
 */
export function useNavIconPlay(cooldownMs = 1200) {
  const [play, setPlay] = useState(0);
  const last = useRef(0);
  const trigger = useCallback(() => {
    const now = performance.now();
    if (now - last.current < cooldownMs) return;
    last.current = now;
    setPlay((n) => n + 1);
  }, [cooldownMs]);

  const handlers = {
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") trigger(); },
    onFocus: (e: React.FocusEvent<HTMLElement>) => { if (e.currentTarget.matches(":focus-visible")) trigger(); },
  };
  return { play, trigger, handlers };
}

const GLYPHS: Record<ExplorerSection, (clipId: string) => React.ReactNode> = {
  // Navigation arrow; on play it lifts up and to the right, leaving a short trail.
  transport: () => (
    <>
      <path className={s.trail} pathLength={1} d="M4 20l5-5" />
      <path className={s.trailFar} pathLength={1} d="M7.5 21.5l2.5-2.5" />
      <g className={s.arrow}>
        <path d="M3.5 11.2 20.5 3.5l-7.7 17-2-7.8z" />
      </g>
    </>
  ),
  // Bed with a pillow at the headboard; the pillow gives, a sparkle glints.
  hotels: () => (
    <>
      <path d="M2.5 5v15" />
      <path d="M2.5 16.5h19V20" />
      <path d="M10.3 16.5v-3.7a2 2 0 0 1 2-2h7.2a2 2 0 0 1 2 2v3.7" />
      <rect className={s.pillow} x="4.3" y="11.6" width="4.6" height="3.4" rx="1.7" />
      <path className={s.sparkle} d="M17 3.2v3.6M15.2 5h3.6" />
    </>
  ),
  // Mountain range; the sun sits behind the peak and rises from below it.
  experiences: (clipId) => (
    <>
      <defs>
        <clipPath id={clipId}>
          <path d="M0 0H24V20H21.5L16 11.5L13.6 15L9 7.5L2.5 20H0Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <circle className={s.sun} cx="14.6" cy="6.6" r="2.4" />
      </g>
      <g className={s.rays}>
        <path d="M14.6 1.6v.9M18.4 3.2l-.6.6M10.8 3.2l.6.6" />
      </g>
      <path d="M2.5 20 9 7.5l4.6 7.5 2.4-3.5 5.5 8.5z" />
    </>
  ),
  // A route from a start point that draws itself to a destination pin.
  trips: () => (
    <>
      <circle className={s.start} cx="5" cy="19" r="1.7" />
      <path className={s.route} pathLength={1} d="M7.4 19H15a3 3 0 0 0 0-6H8.5a3 3 0 0 1 0-6h2.8" />
      <g className={s.pin}>
        <path d="M18 2.8a3.4 3.4 0 0 0-3.4 3.4c0 2.5 3.4 6 3.4 6s3.4-3.5 3.4-6A3.4 3.4 0 0 0 18 2.8z" />
        <circle cx="18" cy="6.2" r="1" />
      </g>
    </>
  ),
};
