"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { EXPLORER_SECTIONS, type ExplorerSection } from "@/lib/explorer/journey";
import { useExplorer } from "../ExplorerContext";
import { PANEL_ID, SECTION_META, tabId } from "../ExplorerNav";
import AnimatedNavIcon, { useNavIconPlay } from "./AnimatedNavIcon";
import styles from "./spatial.module.css";

const GLIDE = { type: "spring", stiffness: 420, damping: 38, mass: 0.9 } as const;
/** Sections drawn with the animated icon family; the rest keep their Lucide icon. */
const ANIMATED: ReadonlySet<ExplorerSection> = new Set(["transport", "experiences", "trips"]);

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

  const setRef = (i: number) => (el: HTMLButtonElement | null) => { refs.current[i] = el; };

  return (
    <nav
      aria-label="Explorer sections"
      className={vertical
        ? "hidden w-[92px] shrink-0 flex-col items-center border-r border-line bg-surface-alt py-4 lg:flex"
        : "fixed inset-x-0 bottom-0 z-[60] border-t border-line/80 bg-surface-alt/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"}
    >
      <div role="tablist" aria-orientation={vertical ? "vertical" : "horizontal"} className={vertical ? "flex flex-col gap-2" : "grid grid-cols-4 gap-1 px-2 py-1.5"}>
        {EXPLORER_SECTIONS.map((s, i) => (
          <NavTab
            key={s}
            section={s}
            active={s === section}
            variant={variant}
            buttonRef={setRef(i)}
            onSelect={() => setSection(s)}
            onKeyDown={(e) => onKeyDown(e, i)}
          />
        ))}
      </div>
    </nav>
  );
}

function NavTab({ section, active, variant, buttonRef, onSelect, onKeyDown }: {
  section: ExplorerSection;
  active: boolean;
  variant: "rail" | "bar";
  buttonRef: (el: HTMLButtonElement | null) => void;
  onSelect: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}) {
  const { label, icon: Lucide, hint } = SECTION_META[section];
  const vertical = variant === "rail";
  const size = vertical ? 26 : 24;
  // Plays once on mouse hover, keyboard focus (arrow keys focus the newly selected tab) and click or tap.
  const { play, trigger, handlers } = useNavIconPlay();

  return (
    <button
      ref={buttonRef}
      id={tabId(section, variant)}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={PANEL_ID}
      tabIndex={active ? 0 : -1}
      {...handlers}
      onClick={() => { onSelect(); trigger(); }}
      onKeyDown={onKeyDown}
      className={`group relative flex flex-col items-center justify-center rounded-2xl transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand ${
        vertical ? "h-[70px] w-[76px] gap-1.5" : "h-[58px] gap-1"
      } ${active ? "text-brand" : "text-[#56605A] hover:text-ink"}`}
    >
      {active && <motion.span layoutId={`spatial-nav-${variant}`} transition={GLIDE} aria-hidden="true" className={styles.navPill} />}
      <span className="relative">
        {ANIMATED.has(section)
          ? <AnimatedNavIcon name={section} play={play} size={size} active={active} />
          : <Lucide size={size} strokeWidth={active ? 1.8 : 1.6} aria-hidden="true" />}
      </span>
      <span className={`relative text-[12px] leading-none tracking-[0.005em] ${active ? "font-semibold" : "font-medium"}`}>{label}</span>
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
}
