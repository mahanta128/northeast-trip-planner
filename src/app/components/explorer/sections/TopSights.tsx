/* eslint-disable @next/next/no-img-element -- sight photos are Google's thumbnails, shown as returned with their listing */
"use client";

import { Loader2, MapPin, Star } from "lucide-react";
import { useSights } from "../spatial/useTransportData";
import { SubHeading } from "./SectionShell";
import styles from "../spatial/spatial.module.css";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Places to visit around the destination from Google Maps (via SerpApi). Shown as listed; ratings are Google reviews. */
export default function TopSights({ origin, destination }: { origin: string; destination: string }) {
  const data = useSights(origin, destination);

  if (data.status === "loading") {
    return (
      <p role="status" className="mb-6 flex items-center gap-2 text-[13.5px] text-ink-muted">
        <Loader2 size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Finding places to visit…
      </p>
    );
  }
  if (data.status === "limit") {
    return <p className="mb-6 text-[13px] text-ink-muted">Places from Google Maps aren&apos;t available right now; Rhinotrek&apos;s live search has reached its limit. The research below still works.</p>;
  }
  // No places (or the service is down): say nothing here; the research below still shows.
  if (data.status !== "ok" || data.sights.length === 0) return null;

  return (
    <section aria-labelledby="top-sights-heading" className="mb-8">
      <SubHeading id="top-sights-heading">Places to visit, from Google Maps</SubHeading>
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {data.sights.map((s, i) => {
          const body = (
            <>
              {s.image
                ? <img src={s.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-sage text-brand"><MapPin size={20} aria-hidden="true" /></span>}
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold leading-snug text-ink">{s.title}</span>
                {s.description && <span className="block text-[12.5px] text-ink-muted">{s.description}</span>}
                {s.rating != null && (
                  <span className="mt-0.5 inline-flex items-center gap-0.5 text-[12.5px] text-ink">
                    <Star size={12} className="fill-current text-[#B7791F]" aria-hidden="true" />
                    {s.rating.toFixed(1)}
                    {s.reviews != null && <span className="text-ink-muted">({s.reviews.toLocaleString("en-IN")})</span>}
                  </span>
                )}
              </span>
            </>
          );
          return (
            <li key={`${s.title}-${i}`} className={`${styles.tile} ${styles.reveal}`} style={{ "--i": i } as React.CSSProperties}>
              {s.link ? (
                <a href={s.link} target="_blank" rel="noopener noreferrer" className="flex gap-3 rounded-[20px] p-3 transition-colors hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand">
                  {body}<span className="sr-only">(opens Google Maps in a new tab)</span>
                </a>
              ) : (
                <div className="flex gap-3 p-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2.5 text-[12px] text-ink-muted">
        From Google Maps via SerpApi, checked {day(data.fetchedAt)}. Ratings are Google reviews; check opening times and access before you go.
      </p>
    </section>
  );
}
