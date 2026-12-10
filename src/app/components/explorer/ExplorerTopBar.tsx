"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Pencil, Search, X } from "lucide-react";
import PlaceCombobox from "../home/PlaceCombobox";
import { DESTINATION_SUGGESTIONS, ORIGIN_SUGGESTIONS } from "@/lib/places/northeast";
import { validateJourney } from "@/lib/explorer/journey";
import { updateExplorerUrl } from "./ExplorerContext";

interface Props {
  origin: string;
  destination: string;
}

/**
 * Persistent Explorer top bar: wordmark and the origin → destination search.
 * A new search updates the URL in place (keeping the current section); the
 * Explorer then starts fresh for the new journey.
 */
export default function ExplorerTopBar({ origin, destination }: Props) {
  const [from, setFrom] = useState(origin);
  const [to, setTo] = useState(destination);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false); // mobile: search collapsed to a summary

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
      <div className="flex flex-col lg:flex-row lg:items-center rounded-2xl lg:rounded-full border border-line bg-surface lg:pl-2">
        <div className="min-w-0 lg:flex-1 px-4 py-2">
          <PlaceCombobox compact label="From" name="from" value={from} onChange={(v) => { setFrom(v); setError(""); }} suggestions={ORIGIN_SUGGESTIONS} placeholder="Bengaluru" />
        </div>
        <div className="relative h-px mx-4 bg-line lg:mx-0 lg:h-8 lg:w-px">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className="absolute right-0 top-1/2 -translate-y-1/2 lg:right-auto lg:left-1/2 lg:-translate-x-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-sage transition-colors focus-visible:outline-2 focus-visible:outline-brand"
          >
            <ArrowLeftRight size={16} strokeWidth={1.8} className="rotate-90 lg:rotate-0" aria-hidden="true" />
          </button>
        </div>
        <div className="min-w-0 lg:flex-1 px-4 lg:pl-7 py-2">
          <PlaceCombobox compact label="To" name="to" value={to} onChange={(v) => { setTo(v); setError(""); }} suggestions={DESTINATION_SUGGESTIONS} placeholder="Shillong" />
        </div>
        <div className="p-2 lg:p-1.5">
          <button
            type="submit"
            className="inline-flex w-full lg:w-auto items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-[14.5px] font-semibold text-white hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Search size={16} strokeWidth={2.2} aria-hidden="true" />
            Search
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mt-1.5 px-3 text-[13px] text-[#A13B2B]">{error}</p>}
    </form>
  );

  return (
    <header className="relative z-[650] shrink-0 border-b border-line bg-surface">
      <div className="flex items-center gap-4 px-4 lg:px-6 py-2.5 lg:py-3">
        <Link
          href="/"
          aria-label="Rhinotrek home"
          className="shrink-0 text-[1.35rem] font-bold tracking-[-0.03em] text-brand leading-none rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          rhinotrek.
        </Link>

        {/* Desktop: full search inline */}
        <div className="hidden lg:block flex-1 max-w-[760px]">{form}</div>

        {/* Mobile/tablet: journey summary that expands into the search */}
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          aria-expanded={editing}
          aria-controls="explorer-mobile-search"
          className="lg:hidden ml-auto flex min-w-0 items-center gap-2 rounded-full border border-line px-3.5 py-2 text-[14px] text-ink focus-visible:outline-2 focus-visible:outline-brand"
        >
          <span className="truncate">{origin}</span>
          <ArrowRight size={14} className="shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="truncate font-semibold">{destination}</span>
          {editing
            ? <X size={15} className="shrink-0 text-ink-muted" aria-label="Close search" />
            : <Pencil size={14} className="shrink-0 text-ink-muted" aria-label="Edit journey" />}
        </button>
      </div>
      {editing && (
        <div id="explorer-mobile-search" className="lg:hidden border-t border-line px-4 py-3">{form}</div>
      )}
    </header>
  );
}
