"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { EXPLORER_SECTIONS } from "@/lib/explorer/journey";
import { useExplorer } from "../ExplorerContext";
import { PANEL_ID, SECTION_META, tabId } from "../ExplorerNav";
import styles from "./spatial.module.css";

const GLIDE = { type: "spring", stiffness: 420, damping: 38, mass: 0.9 } as const;

/**
 * ExplorerNav with the same tab semantics and keys (arrows, Home, End;
 * automatic activation). The active section sits on a glass pill that glides
 * between tabs; reduced motion (MotionConfig in the workspace) makes it jump.
 */
export default function SpatialNav({ variant }: { variant: "rail" | "bar" }) {
  const { section, setSection } = useExplorer();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const vertical = variant === "rail";

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const prev = vertical ? "ArrowUp" : "ArrowLeft";
    const next = vertical ? "ArrowDown" : "ArrowRight";
    let to = -1;
    if (e.key === next) to = (i + 1) % EXPLORER_SECTIONS.length;
    else if (e.key === prev) to = (i - 1 + EXPLORER_SECTIONS.length) % EXPLORER_SECTIONS.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = EXPLORER_SECTIONS.length - 1;
    if (to < 0) return;
    e.preventDefault();
    setSection(EXPLORER_SECTIONS[to]!);
    refs.current[to]?.focus();
  }

  return (
    <nav
      aria-label="Explorer sections"
      className={vertical
        ? "hidden w-[84px] shrink-0 flex-col items-center border-r border-line bg-surface-alt py-4 lg:flex"
        : "fixed inset-x-0 bottom-0 z-[60] border-t border-line/80 bg-surface-alt/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"}
    >
      <div role="tablist" aria-orientation={vertical ? "vertical" : "horizontal"} className={vertical ? "flex flex-col gap-1.5" : "grid grid-cols-4 gap-1 px-2 py-1.5"}>
        {EXPLORER_SECTIONS.map((s, i) => {
          const { label, icon: Icon, hint } = SECTION_META[s];
          const active = s === section;
          return (
            <button
              key={s}
              ref={(el) => { refs.current[i] = el; }}
              id={tabId(s, variant)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={PANEL_ID}
              tabIndex={active ? 0 : -1}
              onClick={() => setSection(s)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`group relative flex flex-col items-center justify-center gap-1 rounded-2xl transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand ${
                vertical ? "h-[64px] w-[68px]" : "h-[56px]"
              } ${active ? "text-brand" : "text-ink-muted hover:text-ink"}`}
            >
              {active && <motion.span layoutId={`spatial-nav-${variant}`} transition={GLIDE} aria-hidden="true" className={styles.navPill} />}
              <Icon size={21} strokeWidth={active ? 2.1 : 1.8} aria-hidden="true" className="relative" />
              <span className={`relative text-[11px] leading-none ${active ? "font-semibold" : "font-medium"}`}>{label}</span>
              {vertical && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-[700] -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
