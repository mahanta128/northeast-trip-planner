"use client";

import { useRef } from "react";
import { BedDouble, Mountain, Navigation, Route, type LucideIcon } from "lucide-react";
import { EXPLORER_SECTIONS, type ExplorerSection } from "@/lib/explorer/journey";
import { useExplorer } from "./ExplorerContext";

export const SECTION_META: Record<ExplorerSection, { label: string; icon: LucideIcon; hint: string }> = {
  transport:   { label: "Transport",   icon: Navigation, hint: "Ways to get there" },
  hotels:      { label: "Hotels",      icon: BedDouble,  hint: "Where to stay" },
  experiences: { label: "Experiences", icon: Mountain,   hint: "Things to see and do" },
  trips:       { label: "Trips",       icon: Route,      hint: "Your day-by-day trip" },
};

export const PANEL_ID = "explorer-panel";
export const tabId = (s: ExplorerSection, variant: "rail" | "bar") => `explorer-tab-${variant}-${s}`;

/**
 * The four primary sections as an accessible tab list: a vertical rail on
 * desktop, a bottom tab bar on mobile. Arrow keys move between tabs
 * (automatic activation), Home/End jump to the ends.
 */
export default function ExplorerNav({ variant }: { variant: "rail" | "bar" }) {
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
        ? "hidden lg:flex w-[76px] shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-3"
        : "lg:hidden fixed inset-x-0 bottom-0 z-[60] border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"}
    >
      <div role="tablist" aria-orientation={vertical ? "vertical" : "horizontal"} className={vertical ? "flex flex-col gap-1" : "grid grid-cols-4"}>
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
              className={`group relative flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand ${
                vertical ? "h-[60px] w-[64px] rounded-xl" : "h-[60px]"
              } ${active ? "text-brand" : "text-ink-muted hover:text-ink"} ${vertical && active ? "bg-sage" : vertical ? "hover:bg-workspace" : ""}`}
            >
              {!vertical && active && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-brand" />}
              <Icon size={21} strokeWidth={active ? 2.1 : 1.8} aria-hidden="true" />
              <span className={`text-[11px] leading-none ${active ? "font-semibold" : "font-medium"}`}>{label}</span>
              {vertical && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 z-[700] -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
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
