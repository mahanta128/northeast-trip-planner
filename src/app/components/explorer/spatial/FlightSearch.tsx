"use client";

import { useId, useState } from "react";
import { ArrowLeftRight, ArrowRight, ChevronDown, ExternalLink, Loader2, Plane, Search } from "lucide-react";
import type { NEState } from "@/lib/places/northeast";
import { AIRPORTS, airportsForState } from "@/lib/flights/airports";
import type { Cabin, FlightOption, TripType } from "@/lib/serpapi/flights";
import { Notice } from "../sections/SectionShell";
import { useFlightSearch, useReturnFlights } from "./useTransportData";
import styles from "./spatial.module.css";
import refined from "../../home/refined/searchRefined.module.css";

/*
 * Flight search (Google Flights via SerpApi). Nothing is searched until the
 * user presses Search. Results are Google's: prices in INR for all travellers
 * together, with the time of the search. The flight destination (an airport
 * in or serving the state) is kept apart from the traveller's destination;
 * onward travel from the airport isn't priced.
 */

const SERIF = "[font-family:var(--font-serif-display),Georgia,serif]";
const CABIN_LABEL: Record<Cabin, string> = { economy: "Economy", premium_economy: "Premium economy", business: "Business", first: "First" };
const MAX_DAYS_AHEAD = 330;

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const istDay = (days = 0) => new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const duration = (min: number | null) => (min == null ? "—" : `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}`);
const hhmm = (t: string) => t.slice(11, 16);
const dayOf = (t: string) => t.slice(0, 10);
const dayLabel = (ymd: string) => new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const stamp = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const stopsLabel = (n: number) => (n === 0 ? "Non-stop" : `${n} stop${n > 1 ? "s" : ""}`);
const cityOf = (code: string) => AIRPORTS[code]?.city.replace(/\s*\(.*\)$/, "") ?? null;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

interface Form { tripType: TripType; depart: string; ret: string; adults: number; cabin: Cabin }

export default function FlightSearch({ origin, destination, state, startDate, travelers }: {
  origin: string; destination: string; state: NEState; startDate?: string; travelers: number;
}) {
  const ids = useId();
  const today = istDay(), last = istDay(MAX_DAYS_AHEAD);
  const [form, setForm] = useState<Form>({
    tripType: "one_way",
    depart: startDate && startDate >= today && startDate <= last ? startDate : "",
    ret: "",
    adults: Math.min(Math.max(travelers || 1, 1), 9),
    cabin: "economy",
  });
  const [error, setError] = useState("");
  const search = useFlightSearch();
  const [lastQuery, setLastQuery] = useState<string | null>(null);
  const airports = airportsForState(state);

  const missing = !form.depart || (form.tripType === "round_trip" && !form.ret);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setError(""); };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.depart) return setError("Choose a departure date.");
    if (form.depart < today || form.depart > last) return setError("Choose a departure date between today and about 11 months ahead.");
    if (form.tripType === "round_trip") {
      if (!form.ret) return setError("Choose a return date.");
      if (form.ret < form.depart) return setError("The return date must be on or after the departure date.");
      if (form.ret > last) return setError("Choose a return date within about 11 months.");
    }
    const p = new URLSearchParams({ from: origin, to: destination, trip: form.tripType, depart: form.depart, adults: String(form.adults), cabin: form.cabin });
    if (form.tripType === "round_trip") p.set("return", form.ret);
    const q = p.toString();
    setLastQuery(q);
    search.run(`/api/flights?${q}`);
  }

  const field = "min-h-11 w-full rounded-xl border border-line bg-white px-3 text-[14px] text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand";
  const label = "mb-1 block font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted";

  return (
    <section aria-labelledby={`${ids}-h`}>
      <h2 id={`${ids}-h`} className="mb-3 mt-10 flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.16em] text-ink-muted">
        <Plane size={14} strokeWidth={2} className="text-brand" aria-hidden="true" /> Flights
      </h2>
      <p className="-mt-1 mb-3 text-[13px] leading-relaxed text-ink-muted">
        We search airports in or serving {state}:{" "}
        {airports.map((a, i) => (
          <span key={a.code}>{i > 0 && (i === airports.length - 1 ? " and " : ", ")}<span className="text-ink">{a.city.replace(/\s*\(.*\)$/, "")} ({a.code})</span></span>
        ))}
        . Your destination is {destination}; travel on from the airport isn&apos;t included.
      </p>

      <form onSubmit={submit} noValidate aria-label="Search flights" className={`rounded-[22px] border border-line bg-white p-4 ${styles.reveal}`}>
        <fieldset>
          <legend className="sr-only">Trip type</legend>
          <div className="inline-flex rounded-full bg-workspace p-1" role="radiogroup" aria-label="Trip type">
            {(["one_way", "round_trip"] as const).map((t) => (
              <label key={t} className={`relative inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${form.tripType === t ? "bg-white text-brand shadow-[0_1px_3px_rgba(20,30,24,0.12)]" : "text-ink-muted hover:text-ink"}`}>
                <input type="radio" name={`${ids}-trip`} value={t} checked={form.tripType === t} onChange={() => set("tripType", t)} className="sr-only" />
                {t === "one_way" ? <ArrowRight size={14} aria-hidden="true" /> : <ArrowLeftRight size={14} aria-hidden="true" />}
                {t === "one_way" ? "One-way" : "Round trip"}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${ids}-dep`} className={label}>Depart</label>
            <input id={`${ids}-dep`} type="date" required min={today} max={last} value={form.depart} onChange={(e) => set("depart", e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor={`${ids}-ret`} className={`${label} ${form.tripType === "one_way" ? "opacity-50" : ""}`}>Return</label>
            <input
              id={`${ids}-ret`} type="date" min={form.depart || today} max={last} value={form.tripType === "round_trip" ? form.ret : ""}
              disabled={form.tripType === "one_way"} required={form.tripType === "round_trip"}
              onChange={(e) => set("ret", e.target.value)} className={`${field} disabled:cursor-not-allowed disabled:bg-workspace disabled:text-ink-muted`}
            />
          </div>
          <div>
            <label htmlFor={`${ids}-pax`} className={label}>Travellers</label>
            <select id={`${ids}-pax`} value={form.adults} onChange={(e) => set("adults", Number(e.target.value))} className={field}>
              {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} adult{n > 1 ? "s" : ""}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${ids}-cab`} className={label}>Cabin</label>
            <select id={`${ids}-cab`} value={form.cabin} onChange={(e) => set("cabin", e.target.value as Cabin)} className={field}>
              {(Object.keys(CABIN_LABEL) as Cabin[]).map((c) => <option key={c} value={c}>{CABIN_LABEL[c]}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            aria-disabled={missing || search.state.status === "loading"}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1F4A33] px-5 text-[14.5px] font-medium text-white shadow-[0_10px_24px_rgba(36,84,56,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-disabled:cursor-not-allowed aria-disabled:bg-[#8FA597] aria-disabled:shadow-none ${refined.plan}`}
          >
            {search.state.status === "loading" ? <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
            Search flights
          </button>
          {missing && !error && <p className="text-[12.5px] text-ink-muted">Choose {form.tripType === "round_trip" ? "your dates" : "a departure date"} to search.</p>}
          {error && <p role="alert" className="text-[13px] text-[#A13B2B]">{error}</p>}
        </div>
      </form>

      <div aria-live="polite" className="mt-4">
        <FlightResults state={search.state} query={lastQuery} destination={destination} />
      </div>

      <p className="mt-3 text-[12px] text-ink-muted">
        Flight data from Google Flights via SerpApi. Prices and seats change quickly, so check before you book. Rhinotrek doesn&apos;t sell tickets.
      </p>
    </section>
  );
}

function FlightResults({ state, query, destination }: { state: ReturnType<typeof useFlightSearch>["state"]; query: string | null; destination: string }) {
  if (state.status === "idle") return null;
  if (state.status === "loading") {
    return (
      <p role="status" className="flex items-center gap-2 text-[13.5px] text-ink-muted">
        <Loader2 size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Searching Google Flights… this can take up to 20 seconds.
      </p>
    );
  }
  if (state.status !== "ok") {
    return <Notice title="No flights to show" icon={<Plane size={17} aria-hidden="true" />}>{state.message}</Notice>;
  }
  const rt = state.tripType === "round_trip";
  return (
    <div>
      <p className="mb-3 text-[13px] leading-relaxed text-ink-muted">
        <span className="font-medium text-ink">{state.options.length} option{state.options.length === 1 ? "" : "s"}</span> from {state.origin.name} on {dayLabel(state.departDate)}
        {rt && state.returnDate ? `, returning ${dayLabel(state.returnDate)}` : ""} · {state.adults} adult{state.adults > 1 ? "s" : ""}, {CABIN_LABEL[state.cabin].toLowerCase()}.
        Prices are {rt ? "round-trip totals" : "totals"} for all travellers, as Google showed them at {stamp(state.searchedAt)}.
        {state.priceInsights?.level && state.priceInsights.typicalRange && (
          <> Google rates these prices as <strong className="font-semibold text-ink">{state.priceInsights.level}</strong> (typical {inr(state.priceInsights.typicalRange[0])}–{inr(state.priceInsights.typicalRange[1])}).</>
        )}
        {state.googleFlightsUrl && (
          <>
            {" "}
            <a href={state.googleFlightsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand underline-offset-2 hover:underline">
              Open this search on Google Flights<ExternalLink size={11} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
            </a>
          </>
        )}
      </p>
      {state.options.length === 0 ? (
        <Notice title="No flights found" icon={<Plane size={17} aria-hidden="true" />}>
          Google Flights found no flights for these dates. Try other dates, or check airline websites directly.
        </Notice>
      ) : (
        <ul className="space-y-3 @container">
          {state.options.map((o, i) => (
            <FlightCard key={i} o={o} index={i} adults={state.adults} roundTrip={rt} query={query} destination={destination} searchedAt={state.searchedAt} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** Lands in a different city from the traveller's destination: say so, without pricing the onward trip. */
function LandingNote({ code, destination }: { code: string; destination: string }) {
  const city = cityOf(code);
  if (!city || city.toLowerCase() === destination.toLowerCase()) return null;
  return (
    <p className="mt-2 rounded-xl bg-sage/60 px-3 py-1.5 text-[12px] text-ink">
      Lands in <strong className="font-semibold">{city} ({code})</strong>. {destination} is onward by road, not included.
    </p>
  );
}

function Route({ o }: { o: FlightOption }) {
  const first = o.legs[0]!, last = o.legs[o.legs.length - 1]!;
  const offset = daysBetween(dayOf(first.from.time), dayOf(last.to.time));
  return (
    <>
      <div className="grid grid-cols-[auto_1fr_auto] items-end gap-3">
        <div>
          <p className={`${SERIF} text-[2rem] font-[630] leading-none tracking-[-0.02em] text-ink`}>{first.from.code}</p>
          <p className="mt-1.5 font-mono text-[14px] font-medium text-ink">{hhmm(first.from.time)}</p>
        </div>
        <div className="pb-6 text-center" aria-hidden="true">
          <p className="font-mono text-[11px] text-ink-muted">{duration(o.totalMin)}</p>
          <div className={`${styles.flightPath} mt-2`}>
            <span className="absolute -left-0.5 -top-[4px] h-1.5 w-1.5 rounded-full bg-brand" />
            {o.layovers.map((l, i) => (
              <span key={i} className="absolute -top-[4.5px] h-2 w-2 -translate-x-1/2 rounded-full border border-brand bg-white" style={{ left: `${((i + 1) / (o.layovers.length + 1)) * 100}%` }} />
            ))}
            <span className="absolute -right-0.5 -top-[4px] h-1.5 w-1.5 rounded-full border border-brand bg-white" />
          </div>
          <p className="mt-2 font-mono text-[10.5px] text-ink-muted">{o.stops === 0 ? "Non-stop" : o.layovers.map((l) => l.code).join(" · ")}</p>
        </div>
        <div className="text-right">
          <p className={`${SERIF} text-[2rem] font-[630] leading-none tracking-[-0.02em] text-ink`}>{last.to.code}</p>
          <p className="mt-1.5 font-mono text-[14px] font-medium text-ink">
            {hhmm(last.to.time)}{offset > 0 && <sup className="ml-0.5 text-[10px] text-brand">+{offset}</sup>}
          </p>
        </div>
      </div>
      <p className="sr-only">
        {first.from.name} at {hhmm(first.from.time)} to {last.to.name} at {hhmm(last.to.time)}{offset > 0 ? `, ${offset} day${offset > 1 ? "s" : ""} later` : ""}.
        {` ${stopsLabel(o.stops)}${o.layovers.length ? ` via ${o.layovers.map((l) => l.name || l.code).join(", ")}` : ""}. Journey time ${duration(o.totalMin)}.`}
      </p>
    </>
  );
}

function Details({ o, id }: { o: FlightOption; id: string }) {
  return (
    <ol id={id} className="space-y-2 text-[12.5px] text-ink">
      {o.legs.map((l, i) => (
        <li key={i}>
          <p>
            <span className="font-semibold">{l.airline} {l.flightNumber}</span>
            {l.aircraft && <span className="text-ink-muted"> · {l.aircraft}</span>}
            {l.durationMin != null && <span className="text-ink-muted"> · {duration(l.durationMin)}</span>}
          </p>
          <p className="text-ink-muted">
            {hhmm(l.from.time)} {l.from.name} ({l.from.code}) → {hhmm(l.to.time)}{dayOf(l.to.time) !== dayOf(l.from.time) ? ` (${dayLabel(dayOf(l.to.time))})` : ""} {l.to.name} ({l.to.code})
          </p>
          {l.notes.length > 0 && <p className="text-[#8A4A20]">{l.notes.join(" · ")}</p>}
          {o.layovers[i] && (
            <p className="mt-1 rounded-lg bg-workspace px-2.5 py-1 text-ink-muted">
              Layover {duration(o.layovers[i]!.durationMin)} in {o.layovers[i]!.name || o.layovers[i]!.code}{o.layovers[i]!.overnight ? " · overnight" : ""}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

function FlightCard({ o, index, adults, roundTrip, query, destination, searchedAt }: {
  o: FlightOption; index: number; adults: number; roundTrip: boolean; query: string | null; destination: string; searchedAt: string;
}) {
  const ids = useId();
  const [open, setOpen] = useState(false);
  const returns = useReturnFlights();
  const airlines = [...new Set(o.legs.map((l) => l.airline))].join(", ");
  const last = o.legs[o.legs.length - 1]!;

  return (
    <li className={`${styles.ticket} ${styles.reveal} overflow-hidden`} style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
      <div className="flex flex-col @xl:flex-row">
        <div className="min-w-0 flex-1 px-5 pb-4 pt-4">
          <p className="flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
            <span className="truncate">{airlines}</span>
            <span className="flex shrink-0 items-center gap-2">
              {o.best && <span className="rounded-full bg-sage px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-brand">Best</span>}
              {stopsLabel(o.stops)}
            </span>
          </p>
          <p className="mb-3 mt-0.5 text-[12px] text-ink-muted">{o.legs.map((l) => l.flightNumber).filter(Boolean).join(" · ")} · {dayLabel(dayOf(o.legs[0]!.from.time))}</p>
          <Route o={o} />
          <LandingNote code={last.to.code} destination={destination} />
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${ids}-d`}
            onClick={() => setOpen((v) => !v)}
            className="mt-3 inline-flex min-h-9 items-center gap-1 rounded-full text-[12.5px] font-medium text-brand focus-visible:outline-2 focus-visible:outline-brand"
          >
            Flight details <ChevronDown size={14} className={styles.chevron} aria-hidden="true" />
          </button>
          <div className={styles.expand} data-open={open} inert={!open}>
            <div className="pt-2"><Details o={o} id={`${ids}-d`} /></div>
          </div>
        </div>

        <div className={`${styles.stub} ${styles.stubSide} flex shrink-0 flex-row items-center justify-between gap-4 px-5 py-4 @xl:w-[190px] @xl:flex-col @xl:items-start @xl:justify-center`}>
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">{roundTrip ? "Round trip from" : "Total"}</p>
            {o.price != null
              ? <p className={`${SERIF} text-[1.6rem] font-[630] leading-tight tracking-[-0.01em] text-ink`}>{inr(o.price)}</p>
              : <p className="text-[13px] text-ink-muted">Price not shown</p>}
            <p className="text-[11.5px] text-ink-muted">{adults} adult{adults > 1 ? "s" : ""} · as of {stamp(searchedAt)}</p>
          </div>
          {roundTrip && o.departureToken && returns.state.status === "idle" && (
            <button
              type="button"
              onClick={() => query && returns.run(`/api/flights?${query}&departure_token=${encodeURIComponent(o.departureToken!)}`)}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#1C3124]/25 bg-white px-4 text-[13px] font-medium text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand @xl:mt-3"
            >
              Choose return flight
            </button>
          )}
        </div>
      </div>

      {roundTrip && returns.state.status !== "idle" && (
        <div className="border-t border-line bg-surface-alt px-5 py-4" aria-live="polite">
          <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">Return flights with this outbound</p>
          {returns.state.status === "loading" && (
            <p role="status" className="flex items-center gap-2 text-[13px] text-ink-muted"><Loader2 size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Finding return flights…</p>
          )}
          {(returns.state.status === "error" || returns.state.status === "invalid" || returns.state.status === "unavailable" || returns.state.status === "limit") && (
            <p className="text-[13px] text-ink-muted">{returns.state.message}</p>
          )}
          {returns.state.status === "ok" && (returns.state.options.length === 0 ? (
            <p className="text-[13px] text-ink-muted">Google Flights found no return flights for this outbound flight.</p>
          ) : (
            <ul className="space-y-2">
              {returns.state.options.map((r, i) => {
                const f = r.legs[0]!, l = r.legs[r.legs.length - 1]!;
                const off = daysBetween(dayOf(f.from.time), dayOf(l.to.time));
                return (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border border-line bg-white px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-ink">
                        {hhmm(f.from.time)} {f.from.code} → {hhmm(l.to.time)}{off > 0 && <sup className="text-[10px] text-brand">+{off}</sup>} {l.to.code}
                        {r.best && <span className="ml-2 rounded-full bg-sage px-2 py-0.5 align-middle text-[10px] font-semibold text-brand">Best</span>}
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        {[...new Set(r.legs.map((x) => x.airline))].join(", ")} · {r.legs.map((x) => x.flightNumber).join(", ")} · {duration(r.totalMin)} · {stopsLabel(r.stops)}
                        {r.layovers.length > 0 && ` (${r.layovers.map((x) => `${x.code} ${duration(x.durationMin)}${x.overnight ? ", overnight" : ""}`).join("; ")})`} · {dayLabel(dayOf(f.from.time))}
                      </p>
                    </div>
                    <p className="text-[15px] font-semibold text-ink">{r.price != null ? <>{inr(r.price)} <span className="text-[11.5px] font-normal text-ink-muted">round trip</span></> : <span className="text-[13px] font-normal text-ink-muted">Price not shown</span>}</p>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      )}
    </li>
  );
}
