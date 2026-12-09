"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import RhyeChat, { RhinoIcon } from "../RhyeChat";

/**
 * "Need a little guidance?" — opens the existing RHYE assistant (same
 * RhyeChat panel and /api/rhye backend as the Planner). This inline CTA
 * replaces the floating RHYE button on the homepage to avoid two competing
 * entry points; the Planner at /plan keeps its floating button.
 */
export default function AskRhyeBar() {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="ask-rhye-heading" className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-t border-line py-8">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full bg-sage text-brand">
            <MessageCircle size={26} strokeWidth={1.9} aria-hidden="true" />
          </div>
          <div>
            <h2 id="ask-rhye-heading" className="text-[1.2rem] sm:text-[1.4rem] font-bold tracking-[-0.01em] text-ink">
              Need a little guidance?
            </h2>
            <p className="text-[15px] sm:text-[1.05rem] text-ink-muted">RHYE, your Northeast travel companion.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex items-center justify-center gap-2.5 self-start sm:self-auto rounded-full bg-brand px-7 py-3.5 text-[16px] font-semibold text-white hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <RhinoIcon size={24} />
          Ask RHYE
        </button>
      </div>

      <RhyeChat open={open} onClose={() => setOpen(false)} tripContext={{}} />
    </section>
  );
}
