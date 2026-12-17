"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, ExternalLink, Loader2, MapPin, Mountain, Search } from "lucide-react";
import type { Experience, ExperienceCategory, PulseItem, ResearchResult, ResearchSource, ResearchStage, SourceType, VerificationStatus } from "@/lib/intelligence/types";
import { useExplorer } from "../ExplorerContext";
import { Notice, SectionHeader, SubHeading } from "./SectionShell";
import TopSights from "./TopSights";

const CATEGORY_LABEL: Record<ExperienceCategory, string> = {
  nature: "Nature", culture: "Culture", adventure: "Adventure", food: "Food", offbeat: "Offbeat", events: "Events",
};
const VERIFICATION: Record<VerificationStatus, { label: string; hint: string; className: string }> = {
  corroborated: { label: "Multiple sources", hint: "Reported by two or more independent sources", className: "bg-sage text-brand" },
  single_source: { label: "Single source", hint: "Reported by one source so far", className: "bg-workspace text-ink" },
  traveller_report: { label: "Traveller reports", hint: "Only forum or social posts — not official confirmation", className: "bg-[#FBF3E4] text-[#7A5A16]" },
  uncertain: { label: "Sources disagree", hint: "Sources conflict on some details", className: "bg-[#FBEAE7] text-[#A13B2B]" },
};
const SOURCE_TYPE: Record<SourceType, string> = {
  official: "Official", news_publication: "News / publication", blog_independent: "Blog / independent", social_anecdotal: "Forum / social",
};
/** Label for a pulse item: what it is and the date it is placed by. Old reports are flagged as possibly out of date. */
function pulseLabel(p: PulseItem): string {
  if (p.freshness === "upcoming") return `Upcoming event · ${fmtDay(p.datedOn)}`;
  if (p.freshness === "earlier") return `Earlier report · ${fmtDay(p.datedOn)}`;
  return `${p.kind === "traveller_discussion" ? "Traveller discussion" : "Recently reported"} · ${fmtDay(p.datedOn)}`;
}
const STAGE_LABEL: Record<ResearchStage, string> = {
  checking: "Checking saved research",
  waiting: "Joining a search already in progress",
  discovering: "Exploring local travel sources",
  extracting: "Discovering experiences",
  organising: "Organising travel insights",
};

const fmtDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) });
const fmtDay = (ymd: string) => fmtDate(`${ymd}T00:00:00`);

/** Only ever link http(s) URLs (re-checked on the client). */
function safeHref(url: string): string | null {
  try { const u = new URL(url); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; }
}

function SourceList({ ids, sources }: { ids: string[]; sources: Map<string, ResearchSource> }) {
  return (
    <ul className="mt-2 space-y-2">
      {ids.map((id) => sources.get(id)).filter((s): s is ResearchSource => Boolean(s)).map((s) => {
        const href = safeHref(s.url);
        return (
          <li key={s.id} className="text-[13px] leading-snug">
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-start gap-1 font-medium text-brand underline-offset-2 hover:underline">
                {s.title}<ExternalLink size={12} className="mt-[3px] shrink-0" aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : <span className="font-medium text-ink">{s.title}</span>}
            <span className="block text-ink-muted">
              {s.publisher} · {SOURCE_TYPE[s.sourceType]} · {s.publishedAt ? `Published ${fmtDay(s.publishedAt)}` : "Publication date not shown"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function ExperienceCard({ e, index, sources, selected, onSelect }: {
  e: Experience; index: number; sources: Map<string, ResearchSource>; selected: boolean; onSelect: () => void;
}) {
  const [showSources, setShowSources] = useState(false);
  const v = VERIFICATION[e.verificationStatus];
  return (
    <article
      id={`card-${e.id}`}
      className={`rounded-2xl border px-4 py-4 transition-colors ${selected ? "border-brand bg-sage/40" : "border-line bg-surface"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-semibold leading-snug text-ink">
            <span className="mr-1.5 text-ink-muted tabular-nums">{index + 1}.</span>{e.name}
          </h3>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            {e.destination} · {CATEGORY_LABEL[e.category]}
            {e.kind === "recently_reported" && " · Recently reported"}
            {e.kind === "traveller_discussion" && " · Traveller discussion"}
          </p>
        </div>
        <span title={v.hint} className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${v.className}`}>{v.label}</span>
      </div>

      <p className="mt-2.5 text-[14px] leading-relaxed text-ink">{e.shortDescription}</p>
      {e.whyVisit && <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted"><span className="font-medium text-ink">Why go: </span>{e.whyVisit}</p>}
      {e.practicalTips.length > 0 && (
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-[13px] text-ink-muted">
          {e.practicalTips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      )}
      {e.seasonalConsiderations && <p className="mt-2 text-[13px] text-ink-muted"><span className="font-medium text-ink">Season: </span>{e.seasonalConsiderations}</p>}
      {e.uncertaintyNote && (
        <p className="mt-2 flex gap-1.5 text-[13px] text-[#A13B2B]"><AlertTriangle size={14} className="mt-[2px] shrink-0" aria-hidden="true" />{e.uncertaintyNote}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowSources((s) => !s)}
          aria-expanded={showSources}
          className="rounded-full border border-line px-3 py-1.5 text-[12.5px] font-medium text-ink hover:bg-workspace focus-visible:outline-2 focus-visible:outline-brand"
        >
          {showSources ? "Hide sources" : `Sources (${e.sourceIds.length})`}
        </button>
        {e.coordinates ? (
          <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[12.5px] font-medium text-ink hover:bg-workspace focus-visible:outline-2 focus-visible:outline-brand"
          >
            <MapPin size={13} aria-hidden="true" />{e.coordinates.approximate ? `Near ${e.destination}` : "Show on map"}
          </button>
        ) : <span className="text-[12px] text-ink-muted">No verified map location</span>}
      </div>
      {e.coordinates?.approximate && selected && (
        <p className="mt-1.5 text-[12px] text-ink-muted">Map shows {e.coordinates.basis}.</p>
      )}
      {showSources && <SourceList ids={e.sourceIds} sources={sources} />}
    </article>
  );
}

function TravelPulse({ result, sources }: { result: ResearchResult; sources: Map<string, ResearchSource> }) {
  return (
    <section aria-labelledby="travel-pulse">
      <h2 id="travel-pulse" className="mb-1 mt-8 text-[16px] font-bold text-ink">RHYE&apos;s Travel Pulse</h2>
      <p className="mb-3 text-[12.5px] text-ink-muted">Upcoming events first, then the latest reports. Shown only when a source gives a date.</p>
      {result.travelPulse.length === 0 ? (
        <p className="rounded-2xl border border-line bg-workspace px-4 py-3 text-[13.5px] text-ink-muted">
          This research didn&apos;t find recent, dated updates for {result.destination}.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {result.travelPulse.map((p) => (
            <li key={p.id} className={`rounded-2xl border px-4 py-3 ${p.freshness === "earlier" ? "border-line bg-workspace" : "border-line bg-surface"}`}>
              <p className={`text-[11.5px] font-semibold uppercase tracking-[0.06em] ${p.freshness === "earlier" ? "text-ink-muted" : "text-brand"}`}>
                {pulseLabel(p)}
              </p>
              <p className="mt-1 text-[14.5px] font-semibold text-ink">{p.title}</p>
              <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-muted">{p.summary}</p>
              {p.freshness === "earlier" && (
                <p className="mt-1.5 flex gap-1.5 text-[12.5px] text-[#7A5A16]">
                  <AlertTriangle size={13} className="mt-[2px] shrink-0" aria-hidden="true" />
                  This report is a few months old and may no longer apply. Check for later updates before you travel.
                </p>
              )}
              <SourceList ids={p.sourceIds} sources={sources} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ExperiencesSection() {
  const { origin, destination, research, selectedMarkerId, setSelectedMarkerId } = useExplorer();
  const { coverage, status, stages, result, fromCache, error, ensureChecked, run } = research;
  const [filter, setFilter] = useState<ExperienceCategory | "all">("all");

  useEffect(() => { ensureChecked(); }, [ensureChecked]);

  // Marker clicked on the map → bring its card into view.
  useEffect(() => {
    if (selectedMarkerId?.startsWith("exp-")) document.getElementById(`card-${selectedMarkerId}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedMarkerId]);

  const sources = useMemo(() => new Map((result?.sources ?? []).map((s) => [s.id, s])), [result]);
  const categories = useMemo(
    () => [...new Set((result?.experiences ?? []).map((e) => e.category))],
    [result],
  );
  const shown = (result?.experiences ?? []).map((e, i) => ({ e, i })).filter(({ e }) => filter === "all" || e.category === filter);

  if (coverage.status !== "covered") {
    return (
      <div>
        <SectionHeader eyebrow="Experiences" title={`Things to do in ${destination.name}`} />
        <TopSights origin={origin} destination={destination.name} />
        <Notice title="Research isn't available for this destination" icon={<Mountain size={17} aria-hidden="true" />}>
          {coverage.message}
        </Notice>
      </div>
    );
  }

  return (
    <div>
      <SectionHeader eyebrow="Experiences" title={`Things to do in ${destination.name}`}>
        {status === "ready" && result && (
          <p className="text-[13px]">
            Researched {fmtDate(result.researchedAt, true)}{fromCache ? " (saved research)" : ""} · {result.sources.length} linked sources
          </p>
        )}
      </SectionHeader>

      <TopSights origin={origin} destination={destination.name} />

      {(status === "idle" || status === "checking") && (
        <p role="status" className="flex items-center gap-2 text-[14px] text-ink-muted">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Checking saved research…
        </p>
      )}

      {status === "none" && (
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-[15px] font-semibold text-ink">Discover experiences in {destination.name}</p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">
            RHYE searches public sources (official tourism sites, news, travel writing and traveller discussions) and links
            every finding to where it came from. It takes about a minute.
          </p>
          <button
            type="button"
            onClick={run}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-[14.5px] font-semibold text-white hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Search size={16} aria-hidden="true" /> Discover experiences
          </button>
        </div>
      )}

      {status === "running" && (
        <div role="status" aria-live="polite" className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-[15px] font-semibold text-ink">Researching {destination.name}</p>
          <ol className="mt-3 space-y-2">
            {stages.filter((s) => s !== "checking").map((s, i, arr) => {
              const current = i === arr.length - 1;
              return (
                <li key={s} className={`flex items-center gap-2.5 text-[14px] ${current ? "text-ink" : "text-ink-muted"}`}>
                  {current ? <Loader2 size={16} className="animate-spin text-brand" aria-hidden="true" /> : <Check size={16} className="text-brand" aria-hidden="true" />}
                  {STAGE_LABEL[s]}
                </li>
              );
            })}
            {stages.filter((s) => s !== "checking").length === 0 && (
              <li className="flex items-center gap-2.5 text-[14px] text-ink"><Loader2 size={16} className="animate-spin text-brand" aria-hidden="true" />Starting research</li>
            )}
          </ol>
        </div>
      )}

      {status === "error" && (
        <div role="alert" className="rounded-2xl border border-[#F1D2CC] bg-[#FDF6F4] p-5">
          <p className="text-[15px] font-semibold text-ink">Research didn&apos;t complete</p>
          <p className="mt-1 text-[13.5px] text-ink-muted">{error} No results were made up in its place.</p>
          <button
            type="button"
            onClick={run}
            className="mt-3 rounded-full border border-brand px-4 py-2 text-[14px] font-medium text-brand hover:bg-brand hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-brand"
          >
            Try again
          </button>
        </div>
      )}

      {status === "ready" && result && (
        <>
          {categories.length > 1 && (
            <div role="group" aria-label="Filter experiences" className="mb-4 flex flex-wrap gap-1.5">
              {(["all", ...categories] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={filter === c}
                  onClick={() => setFilter(c)}
                  className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                    filter === c ? "bg-brand text-white" : "border border-line bg-surface text-ink hover:bg-workspace"
                  }`}
                >
                  {c === "all" ? "All" : CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
          )}

          {result.experiences.length === 0 ? (
            <Notice title="No source-backed experiences found">Research didn&apos;t find enough linked evidence to list experiences here.</Notice>
          ) : (
            <div className="space-y-3">
              {shown.map(({ e, i }) => (
                <ExperienceCard
                  key={e.id}
                  e={e}
                  index={i}
                  sources={sources}
                  selected={selectedMarkerId === e.id}
                  onSelect={() => setSelectedMarkerId(selectedMarkerId === e.id ? null : e.id)}
                />
              ))}
            </div>
          )}

          <TravelPulse result={result} sources={sources} />

          {result.warnings.length > 0 && (
            <>
              <SubHeading>Research notes</SubHeading>
              <ul className="list-disc space-y-1 pl-5 text-[13px] text-ink-muted">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </>
          )}

          <p className="mt-8 border-t border-line pt-4 text-[12px] leading-relaxed text-ink-muted">
            Summaries of public sources, researched by RHYE with AI on {fmtDate(result.researchedAt)}. Rhinotrek hasn&apos;t independently verified them.
            Check opening times, permits and conditions before you travel. Some source links to travel sites may be affiliate
            links.{" "}
            <Link href="/privacy#affiliate-disclosure" className="underline underline-offset-2 hover:text-ink">Affiliate disclosure</Link>
          </p>
        </>
      )}
    </div>
  );
}
