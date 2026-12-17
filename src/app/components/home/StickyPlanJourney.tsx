"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

/** The hero's journey forms (one for xl desktops, one for smaller screens; only one is shown). */
const FORMS = 'form[aria-label="Plan a journey"]';

function visibleForm(): HTMLFormElement | null {
  return [...document.querySelectorAll<HTMLFormElement>(FORMS)].find((f) => f.getClientRects().length > 0) ?? null;
}

/**
 * Once the hero's search has scrolled out of view, a "Plan journey" pill
 * stays pinned to the bottom of the screen. It takes people back to the top
 * and puts the cursor in the From field. Search logic is untouched.
 */
export default function StickyPlanJourney() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const form = visibleForm();
      setShown(!!form && form.getBoundingClientRect().bottom < 0);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  function backToSearch() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    const from = visibleForm()?.querySelector<HTMLInputElement>('input[name="from"]');
    // Focus without a second jump; the page is already on its way up.
    from?.focus({ preventScroll: true });
  }

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4 sm:bottom-6 sm:justify-end sm:px-6 lg:px-10 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity ${
        shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0 motion-reduce:translate-y-0"
      }`}
    >
      <button
        type="button"
        onClick={backToSearch}
        tabIndex={shown ? 0 : -1}
        aria-hidden={!shown}
        className={`inline-flex min-h-12 items-center gap-2 rounded-full bg-[#1F4A33] px-6 text-[16px] font-medium text-white shadow-[0_14px_30px_-8px_rgba(20,48,32,0.5),0_2px_6px_rgba(20,48,32,0.2)] ring-1 ring-white/15 transition-[background-color,transform] duration-200 hover:bg-brand-hover active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
          shown ? "pointer-events-auto" : ""
        }`}
      >
        Plan journey
        <ArrowUp size={18} strokeWidth={2} aria-hidden="true" />
        <span className="sr-only">: back to the journey search at the top</span>
      </button>
    </div>
  );
}
