/* eslint-disable @next/next/no-img-element -- hotel photos are Google's thumbnails, shown as returned with their listing */
"use client";

import { useId, useState } from "react";
import { BedDouble, ExternalLink, Loader2, Search, Star } from "lucide-react";
import type { HotelOption } from "@/lib/serpapi/hotels";
import { useHotelSearch } from "../spatial/useTransportData";
import { Notice } from "./SectionShell";
import styles from "../spatial/spatial.module.css";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const day = (ymd: string) => new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const istDay = (days = 0) => new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Hotels from Google Hotels (via SerpApi), searched only when the user asks; prices as found then, never live availability. */
export default function LiveHotels({ origin, destination, startDate, adults }: { origin: string; destination: string; startDate?: string; adults?: number }) {
  const ids = useId();
  const today = istDay(), last = istDay(330);
  const [checkIn, setCheckIn] = useState(startDate && startDate >= today && startDate <= last ? startDate : "");
  const [nights, setNights] = useState(2);
  const [guests, setGuests] = useState(Math.min(Math.max(adults || 2, 1), 6));
  const [error, setError] = useState("");
  const search = useHotelSearch();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!checkIn) return setError("Choose a check-in date.");
    if (checkIn < today || checkIn > last) return setError("Choose a check-in date between today and about 11 months ahead.");
    setError("");
    search.run(`/api/hotels?${new URLSearchParams({ from: origin, to: destination, checkin: checkIn, nights: String(nights), adults: String(guests) })}`);
  }

  const field = "min-h-11 w-full rounded-xl border border-line bg-white px-3 text-[14px] text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand";
  const label = "mb-1 block font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted";
  const data = search.state;

  return (
    <section aria-labelledby={`${ids}-h`}>
      <h3 id={`${ids}-h`} className="sr-only">Search hotels in {destination}</h3>
      <form onSubmit={submit} noValidate aria-label="Search hotels" className="mb-4 rounded-[22px] border border-line bg-white p-4">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor={`${ids}-in`} className={label}>Check-in</label>
            <input id={`${ids}-in`} type="date" required min={today} max={last} value={checkIn} onChange={(e) => { setCheckIn(e.target.value); setError(""); }} className={field} />
          </div>
          <div>
            <label htmlFor={`${ids}-n`} className={label}>Nights</label>
            <select id={`${ids}-n`} value={nights} onChange={(e) => setNights(Number(e.target.value))} className={field}>
              {Array.from({ length: 14 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${ids}-g`} className={label}>Guests</label>
            <select id={`${ids}-g`} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className={field}>
              {Array.from({ length: 6 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} adult{n > 1 ? "s" : ""}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            aria-disabled={!checkIn || data.status === "loading"}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1F4A33] px-5 text-[14.5px] font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-disabled:cursor-not-allowed aria-disabled:bg-[#8FA597]"
          >
            {data.status === "loading" ? <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
            Search hotels
          </button>
          {!checkIn && !error && <p className="text-[12.5px] text-ink-muted">Choose a check-in date to search.</p>}
          {error && <p role="alert" className="text-[13px] text-[#A13B2B]">{error}</p>}
        </div>
      </form>

      <div aria-live="polite">
        {data.status === "loading" && (
          <p role="status" className="flex items-center gap-2 text-[13.5px] text-ink-muted">
            <Loader2 size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Searching Google Hotels…
          </p>
        )}
        {data.status !== "idle" && data.status !== "loading" && data.status !== "ok" && (
          <Notice title="No hotels to show" icon={<BedDouble size={17} aria-hidden="true" />}>{data.message}</Notice>
        )}
        {data.status === "ok" && (
          <>
            <p className="mb-4 text-[13px] leading-relaxed text-ink-muted">
              Places to stay in {data.place} for {data.adults} adult{data.adults > 1 ? "s" : ""}, {day(data.checkIn)} to {day(data.checkOut)} ({data.nights} night{data.nights > 1 ? "s" : ""}).
              Lowest prices Google listed when we searched on {when(data.fetchedAt)}. Prices and rooms change, so check before you book.
            </p>
            {data.hotels.length === 0 ? (
              <Notice title="No hotels found" icon={<BedDouble size={17} aria-hidden="true" />}>Google listed no hotels for these dates.</Notice>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {data.hotels.map((h, i) => <HotelCard key={`${h.name}-${i}`} h={h} index={i} />)}
              </ul>
            )}
            <p className="mt-3 flex flex-wrap items-center gap-x-1 text-[12px] text-ink-muted">
              Hotel data from Google Hotels via SerpApi; Rhinotrek isn&apos;t affiliated with these properties.
              <a href={data.googleUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand underline-offset-2 hover:underline">
                Check prices on Google<ExternalLink size={12} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
              </a>
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function HotelCard({ h, index }: { h: HotelOption; index: number }) {
  const meta = [h.kind === "rental" ? "Holiday rental" : h.hotelClass].filter(Boolean).join(" · ");
  return (
    <li className={`${styles.ticket} ${styles.reveal} flex flex-col overflow-hidden`} style={{ "--i": index } as React.CSSProperties}>
      {h.image
        ? <img src={h.image} alt="" loading="lazy" className="h-36 w-full object-cover" referrerPolicy="no-referrer" />
        : <div className="flex h-36 items-center justify-center bg-sage/60 text-brand"><BedDouble size={28} aria-hidden="true" /></div>}
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <p className="text-[15px] font-semibold leading-snug text-ink">{h.name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-ink-muted">
          {meta && <span>{meta}</span>}
          {meta && h.rating != null && <span aria-hidden="true">·</span>}
          {h.rating != null && (
            <span className="inline-flex items-center gap-0.5 text-ink">
              <Star size={12} className="fill-current text-[#B7791F]" aria-hidden="true" />
              {h.rating.toFixed(1)}
              {h.reviews != null && <span className="text-ink-muted">({h.reviews.toLocaleString("en-IN")} reviews)</span>}
            </span>
          )}
        </p>
        {h.amenities.length > 0 && <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-ink-muted">{h.amenities.join(" · ")}</p>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pt-3">
          <div>
            {h.pricePerNight != null ? (
              <>
                <p className="whitespace-nowrap text-[17px] font-semibold text-ink">{inr(h.pricePerNight)}<span className="text-[12.5px] font-normal text-ink-muted"> / night</span></p>
                {h.totalPrice != null && <p className="whitespace-nowrap text-[11.5px] text-ink-muted">{inr(h.totalPrice)} total, as listed</p>}
              </>
            ) : (
              <p className="text-[13px] text-ink-muted">Price not listed</p>
            )}
          </div>
          {h.link && (
            <a
              href={h.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-[#1C3124]/25 bg-white px-3.5 text-[12.5px] font-medium text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Website<ExternalLink size={11} aria-hidden="true" /><span className="sr-only">for {h.name} (opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </li>
  );
}
