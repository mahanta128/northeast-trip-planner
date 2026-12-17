"use client";

import { useRef } from "react";
import styles from "./heroRefined.module.css";

/**
 * A floating Liquid Glass card. With a mouse it tilts a little toward the
 * pointer (at most 5°) and a soft reflection follows it; touch, pen and
 * Reduce Motion leave it still. Pointer values are batched into one
 * requestAnimationFrame per frame.
 */
export default function GlassCard({
  className = "",
  style,
  children,
}: {
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function apply(vars: Record<string, string>) {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = ref.current;
      if (!el) return;
      for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
    });
  }

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width;
    const v = (e.clientY - r.top) / r.height;
    apply({
      "--rx": `${((0.5 - v) * 8).toFixed(2)}deg`,
      "--ry": `${((u - 0.5) * 10).toFixed(2)}deg`,
      "--mx": `${(u * 100).toFixed(1)}%`,
      "--my": `${(v * 100).toFixed(1)}%`,
      "--glare": "1",
    });
  }

  function onLeave() {
    apply({ "--rx": "0deg", "--ry": "0deg", "--glare": "0" });
  }

  return (
    <div ref={ref} className={`${styles.glass} ${className}`} style={style} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
}
