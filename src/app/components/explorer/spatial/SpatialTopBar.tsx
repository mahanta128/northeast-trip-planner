"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Pencil, Search, X } from "lucide-react";
import PlaceCombobox from "../../home/PlaceCombobox";
import refined from "../../home/refined/searchRefined.module.css";
import { DESTINATION_SUGGESTIONS, ORIGIN_SUGGESTIONS } from "@/lib/places/northeast";
import { validateJourney } from "@/lib/explorer/journey";
import { updateExplorerUrl } from "../ExplorerContext";

/**
 * The Explorer top bar in the homepage's search-capsule design: the same
 * glass, eased field focus and tactile button. Behaviour matches
 * ExplorerTopBar exactly: a new search rewrites the URL in place and keeps
 * the current section.
 */
export default function SpatialTopBar({ origin, destination }: { origin: string; destination: string }) {
  const [from, setFrom] = useState(origin);
  const [to, setTo] = useState(destination);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false); // phones: search collapsed to a summary

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const check = validateJourney(from, to);
    if (!check.ok) return setError(check.error);
    setError("");
    setEditing(false);
    if (check.origin === origin && check.destination.name === destination) return;
    updateExplorerUrl((p) => {
      const section = p.get("section");
      for (const k of [...p.keys()]) p.delete(k);
      p.set("from", check.origin);
      p.set("to", check.destination.name);
      if (section) p.set("section", section);
    });
  }

  function swap() {
    setFrom(to);
    setTo(from);
    setError("");
  }

  const form = (
    <form onSubmit={submit} noValidate aria-label="Change journey" className="w-full">
      <div className={`lg-glass flex flex-col rounded-[24px] p-1.5 lg:flex-row lg:items-center lg:rounded-full ${refined.glass}`}>
        <div className={`min-w-0 rounded-2xl px-4 py-1.5 lg:flex-1 lg:rounded-full lg:pl-5 ${refined.field}`}>
          <PlaceCombobox compact label="From" name="from" value={from} onChange={(v) => { setFrom(v); setError(""); }} suggestions={ORIGIN_SUGGESTIONS} placeholder="Bengaluru" />
        </div>
        <div className="relative mx-4 h-px bg-line lg:mx-1 lg:h-auto lg:bg-transparent">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className={`absolute right-0 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/80 text-ink transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-brand lg:static lg:translate-y-0 ${refined.swap}`}
          >
            <ArrowLeftRight size={16} strokeWidth={1.8} className="rotate-90 lg:rotate-0" aria-hidden="true" />
          </button>
        </div>
        <div className={`min-w-0 rounded-2xl px-4 py-1.5 lg:flex-1 lg:rounded-full lg:pl-5 ${refined.field}`}>
          <PlaceCombobox compact label="To" name="to" value={to} onChange={(v) => { setTo(v); setError(""); }} suggestions={DESTINATION_SUGGESTIONS} placeholder="Shillong" />
        </div>
        <div className="p-1 lg:p-0">
          <button
            type="submit"
            className={`inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1F4A33] px-6 py-3 text-[15px] font-medium text-white shadow-[0_10px_24px_rgba(36,84,56,0.28)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:w-auto ${refined.plan}`}
          >
            <Search size={16} strokeWidth={2.2} aria-hidden="true" />
            Search
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mt-1.5 px-4 text-[13px] text-[#A13B2B]">{error}</p>}
    </form>
  );

  return (
    <header className="relative z-[650] shrink-0 border-b border-line/70 bg-gradient-to-b from-[#EEF2F4] to-surface-alt">
      <div className="flex items-center gap-5 px-4 py-2.5 lg:px-6 lg:py-3">
        <Link
          href="/"
          aria-label="Rhinotrek home"
          className="shrink-0 rounded-md text-[1.45rem] font-bold leading-none tracking-[-0.03em] text-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          rhinotrek.
        </Link>

        <div className="hidden max-w-[820px] flex-1 lg:block">{form}</div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          aria-expanded={editing}
          aria-controls="spatial-mobile-search"
          className="lg-glass ml-auto flex min-h-11 min-w-0 items-center gap-2 rounded-full px-4 text-[14px] text-ink focus-visible:outline-2 focus-visible:outline-brand lg:hidden"
        >
          <span className="truncate">{origin}</span>
          <ArrowRight size={14} className="shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="truncate font-semibold">{destination}</span>
          {editing
            ? <X size={15} className="shrink-0 text-ink-muted" aria-label="Close search" />
            : <Pencil size={14} className="shrink-0 text-ink-muted" aria-label="Edit journey" />}
        </button>
      </div>
      {editing && <div id="spatial-mobile-search" className="border-t border-line/70 px-4 py-3 lg:hidden">{form}</div>}
    </header>
  );
}
