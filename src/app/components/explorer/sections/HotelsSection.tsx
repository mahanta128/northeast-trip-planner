"use client";

import { BedDouble } from "lucide-react";
import { useExplorer } from "../ExplorerContext";
import { Notice, SectionHeader, SubHeading } from "./SectionShell";

/*
 * Accommodation discovery isn't built yet. No hotel names, prices, ratings or
 * availability are shown — only what this section will cover.
 */
const CATEGORIES = [
  { name: "Budget stays", text: "Guesthouses and simple rooms." },
  { name: "Comfortable stays", text: "Mid-range hotels with good basics." },
  { name: "Premium stays", text: "Boutique and upscale properties." },
  { name: "Homestays", text: "Rooms in local homes, common in the hills." },
  { name: "Resorts", text: "Stays with grounds and on-site dining." },
  { name: "Areas to stay", text: "Which part of town or valley to base yourself in." },
];

export default function HotelsSection() {
  const { destination, trip } = useExplorer();
  const base = trip.status === "ready" ? trip.plan?.stay.base : undefined;

  return (
    <div>
      <SectionHeader eyebrow="Hotels" title={`Stays in ${destination.name}`} />

      <Notice title="Accommodation discovery is being developed" icon={<BedDouble size={17} aria-hidden="true" />}>
        Rhinotrek doesn&apos;t list hotels yet, so you won&apos;t see names, prices, ratings or availability here.
      </Notice>

      {base && (
        <>
          <SubHeading>From your trip plan</SubHeading>
          <div className="rounded-2xl border border-line bg-surface px-4 py-3">
            <p className="text-[14.5px] text-ink">Suggested base: <strong className="font-semibold">{base}</strong></p>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">AI-suggested when your trip was created. Not a verified recommendation.</p>
          </div>
        </>
      )}

      <SubHeading>What you&apos;ll be able to explore</SubHeading>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {CATEGORIES.map((c) => (
          <li key={c.name} className="rounded-2xl border border-line bg-surface px-4 py-3">
            <p className="text-[14.5px] font-semibold text-ink">{c.name}</p>
            <p className="mt-0.5 text-[13px] text-ink-muted">{c.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
