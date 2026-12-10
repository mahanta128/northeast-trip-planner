/**
 * Runtime validation and assembly of research output.
 *
 * The extraction model's JSON is treated as untrusted: every field is
 * type-checked and length-limited, source references must point at sources
 * that were actually cited during web research, and verification status,
 * source tiers, coordinates and Travel Pulse eligibility are all computed
 * here from evidence — never taken from the model.
 */
import { resolveCoordsExact } from "../../app/lib/geo";
import { resolveNortheastDestination } from "../places/northeast";
import { RESEARCH_CONFIG } from "./config";
import { classifySource, hostnameOf, registrableDomain } from "./sources";
import {
  EVIDENCE_KINDS, EXPERIENCE_CATEGORIES,
  type EvidenceKind, type Experience, type ExperienceCategory, type PulseItem, type ResearchResult, type ResearchSource,
} from "./types";

/* ─── Primitive validators ─────────────────────────────────── */

const URL_IN_TEXT = /\bhttps?:\/\/\S+|\bwww\.\S+/gi;

/** Plain text only: strips control characters, URLs and markdown link syntax, collapses whitespace, caps length. */
export function cleanText(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v
    .replace(/\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, "$1") // markdown links → text (one level of nested parens)
    .replace(URL_IN_TEXT, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** yyyy-mm-dd that is a real calendar date, else null. */
export function isoDate(v: unknown): string | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : v;
}

const daysBetween = (a: string, b: string) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;

/* ─── De-duplication ──────────────────────────────────────── */

const NAME_ALIASES: [RegExp, string][] = [
  [/\bcherrapunj(i|ee)\b/g, "sohra"],
  [/\bwarichora\b/g, "wari chora"],
  [/\bbarapani\b/g, "umiam"],
  [/\bumiam lake\b/g, "umiam"],
  [/\bwaterfalls?\b|\bfall\b/g, "falls"],
  [/\bliving roots? bridges?\b/g, "living root bridge"],
  [/\bdouble[- ]decker\b/g, "double decker"],
  [/\bumngot river\b/g, "umngot"],
];

/** Normalised name for de-duplication: case, accents, punctuation and known aliases folded. */
export function canonicalName(name: string): string {
  let s = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  s = s.replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");
  for (const [re, to] of NAME_ALIASES) s = s.replace(re, to);
  return s.replace(/\s+/g, " ").trim();
}

/* ─── Raw extraction shape (from the model) ───────────────── */

export interface RawSourceInput {
  id: string;
  url: string;
  title: string;
}

interface RawExperience {
  name?: unknown; locality?: unknown; category?: unknown; kind?: unknown;
  shortDescription?: unknown; whyVisit?: unknown; practicalTips?: unknown;
  seasonalConsiderations?: unknown; sourceIds?: unknown; conflicting?: unknown; conflictNote?: unknown;
}
interface RawPulse { title?: unknown; summary?: unknown; kind?: unknown; eventDate?: unknown; sourceIds?: unknown }
interface RawSourceMeta { id?: unknown; publishedAt?: unknown; publisher?: unknown }

/** JSON schema used for the extraction step (OpenAI structured outputs, strict). */
export const EXTRACTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["experiences", "travelPulse", "sources"],
  properties: {
    experiences: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "locality", "category", "kind", "shortDescription", "whyVisit", "practicalTips", "seasonalConsiderations", "sourceIds", "conflicting", "conflictNote"],
        properties: {
          name: { type: "string" },
          locality: { type: "string" },
          category: { type: "string", enum: [...EXPERIENCE_CATEGORIES] },
          kind: { type: "string", enum: [...EVIDENCE_KINDS] },
          shortDescription: { type: "string" },
          whyVisit: { type: "string" },
          practicalTips: { type: "array", items: { type: "string" } },
          seasonalConsiderations: { type: ["string", "null"] },
          sourceIds: { type: "array", items: { type: "string" } },
          conflicting: { type: "boolean" },
          conflictNote: { type: ["string", "null"] },
        },
      },
    },
    travelPulse: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "summary", "kind", "eventDate", "sourceIds"],
        properties: {
          title: { type: "string" },
          summary: { type: "string" },
          kind: { type: "string", enum: ["recently_reported", "upcoming_event", "traveller_discussion"] },
          eventDate: { type: ["string", "null"] },
          sourceIds: { type: "array", items: { type: "string" } },
        },
      },
    },
    sources: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "publishedAt", "publisher"],
        properties: {
          id: { type: "string" },
          publishedAt: { type: ["string", "null"] },
          publisher: { type: ["string", "null"] },
        },
      },
    },
  },
} as const;

/* ─── Assembly ─────────────────────────────────────────────── */

export interface AssembleInput {
  destination: string;
  state: string;
  /** Sources actually cited during web research (ids S1…Sn). The only sources results may reference. */
  citedSources: RawSourceInput[];
  extraction: unknown;
  model: string;
  searchCalls: number;
  now: Date;
  researchId: string;
}

function validIds(v: unknown, allowed: Set<string>): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === "string" && allowed.has(x)))];
}

/** Evidence-based status from the cited sources. */
export function verificationFor(sourceIds: string[], byId: Map<string, ResearchSource>, conflicting: boolean): Experience["verificationStatus"] {
  if (conflicting) return "uncertain";
  const sources = sourceIds.map((id) => byId.get(id)).filter((s): s is ResearchSource => Boolean(s));
  const independent = new Set(sources.filter((s) => s.tier < 4).map((s) => registrableDomain(s.url)));
  if (independent.size >= 2) return "corroborated";
  if (independent.size === 1) return "single_source";
  return "traveller_report";
}

/**
 * Exact position only when the experience itself is a known place. An
 * approximate (town) position is used only when the reported locality is a
 * different known place than the searched destination — the searched town
 * alone says nothing about where an attraction is.
 */
function locate(name: string, locality: string, destination: string): Experience["coordinates"] {
  const exact = resolveCoordsExact(name);
  if (exact) return { lat: exact[0], lng: exact[1], approximate: false, basis: "Rhinotrek place list" };
  const near = locality ? resolveCoordsExact(locality) : null;
  const searched = resolveCoordsExact(destination);
  if (near && !(searched && near[0] === searched[0] && near[1] === searched[1])) {
    return { lat: near[0], lng: near[1], approximate: true, basis: `${locality} (town position, not the exact spot)` };
  }
  return null;
}

/**
 * Well-known places just outside the Northeast that often appear in its
 * travel results (West Bengal hills and Dooars, Bhutan, Bangladesh).
 */
const OUTSIDE_REGION = [
  "darjeeling", "kalimpong", "mirik", "siliguri", "bagdogra", "sandakphu", "jaldapara", "gorumara", "cooch behar",
  "bhutan", "thimphu", "paro", "punakha", "phuentsholing",
  "bangladesh", "sylhet", "jaflong", "chittagong", "dhaka",
];
const outsideRegion = (text: string) => {
  const t = ` ${text.toLowerCase().replace(/[^a-z]+/g, " ")} `;
  return OUTSIDE_REGION.some((w) => t.includes(` ${w} `));
};

/** True when the place is known to be in a different state, or outside the Northeast (geographic relevance check). */
function outsideState(text: string, state: string): boolean {
  if (!text) return false;
  if (outsideRegion(text)) return true;
  const r = resolveNortheastDestination(text);
  return Boolean(r && r.state !== state);
}

export function assembleResult(input: AssembleInput): ResearchResult {
  const { destination, state, now } = input;
  const today = now.toISOString().slice(0, 10);
  const researchedAt = now.toISOString();
  const raw = (input.extraction && typeof input.extraction === "object" ? input.extraction : {}) as {
    experiences?: unknown; travelPulse?: unknown; sources?: unknown;
  };

  // Sources: only cited ones; enrich with publisher/date reported by extraction, validated.
  const meta = new Map<string, RawSourceMeta>();
  if (Array.isArray(raw.sources)) for (const m of raw.sources as RawSourceMeta[]) if (typeof m?.id === "string") meta.set(m.id, m);
  const sources: ResearchSource[] = input.citedSources.slice(0, RESEARCH_CONFIG.maxSources).map((s) => {
    const m = meta.get(s.id);
    const published = isoDate(m?.publishedAt);
    const { tier, sourceType } = classifySource(s.url);
    return {
      id: s.id,
      title: cleanText(s.title, 160) || hostnameOf(s.url),
      url: s.url,
      publisher: cleanText(m?.publisher, 80) || hostnameOf(s.url),
      sourceType,
      tier,
      publishedAt: published && published <= today ? published : null,
      retrievedAt: researchedAt,
    };
  });
  const byId = new Map(sources.map((s) => [s.id, s]));
  const allowed = new Set(byId.keys());
  const recentlyDated = (ids: string[]) =>
    ids.some((id) => { const p = byId.get(id)?.publishedAt; return p != null && daysBetween(p, today) <= RESEARCH_CONFIG.pulseWindowDays; });

  // Experiences: validate, drop unsupported / out-of-state, de-duplicate.
  const merged = new Map<string, Experience>();
  for (const e of (Array.isArray(raw.experiences) ? raw.experiences : []) as RawExperience[]) {
    const name = cleanText(e?.name, 90);
    const locality = cleanText(e?.locality, 60);
    const category = EXPERIENCE_CATEGORIES.includes(e?.category as ExperienceCategory) ? (e!.category as ExperienceCategory) : null;
    const sourceIds = validIds(e?.sourceIds, allowed);
    const shortDescription = cleanText(e?.shortDescription, 280);
    if (!name || !category || !shortDescription || sourceIds.length === 0) continue; // unsupported claims are omitted
    if (outsideState(name, state) || outsideState(locality, state)) continue;

    let kind: EvidenceKind = EVIDENCE_KINDS.includes(e?.kind as EvidenceKind) ? (e!.kind as EvidenceKind) : "established";
    if (kind === "upcoming_event") kind = "established"; // dated events belong in Travel Pulse
    const onlySocial = sourceIds.every((id) => byId.get(id)!.tier === 4);
    if (kind === "recently_reported" && !recentlyDated(sourceIds)) kind = onlySocial ? "traveller_discussion" : "established";
    if (kind === "established" && onlySocial) kind = "traveller_discussion";

    const conflicting = e?.conflicting === true;
    const key = canonicalName(name);
    const tips = Array.isArray(e?.practicalTips) ? (e!.practicalTips as unknown[]).map((t) => cleanText(t, 200)).filter(Boolean) : [];
    const existing = merged.get(key);
    if (existing) {
      existing.sourceIds = [...new Set([...existing.sourceIds, ...sourceIds])];
      existing.practicalTips = [...new Set([...existing.practicalTips, ...tips])].slice(0, 4);
      if (conflicting) existing.uncertaintyNote = existing.uncertaintyNote ?? (cleanText(e?.conflictNote, 240) || "Sources disagree on some details.");
      existing.verificationStatus = verificationFor(existing.sourceIds, byId, existing.uncertaintyNote != null);
      continue;
    }
    merged.set(key, {
      id: `exp-${key.replace(/\s+/g, "-").slice(0, 48)}`,
      name,
      canonicalName: key,
      destination: locality || destination,
      state,
      category,
      kind,
      shortDescription,
      whyVisit: cleanText(e?.whyVisit, 280),
      practicalTips: tips.slice(0, 4),
      seasonalConsiderations: cleanText(e?.seasonalConsiderations, 240) || null,
      coordinates: locate(name, locality, destination),
      sourceIds,
      verificationStatus: verificationFor(sourceIds, byId, conflicting),
      uncertaintyNote: conflicting ? cleanText(e?.conflictNote, 240) || "Sources disagree on some details." : null,
      lastResearchedAt: researchedAt,
    });
  }
  const experiences = [...merged.values()].slice(0, RESEARCH_CONFIG.maxExperiences);

  // Travel Pulse: only items with dated evidence (recent source date or a stated event date in range).
  // All eligible items are collected, ordered (upcoming soonest first, then reports newest first), then capped.
  const eligible: Omit<PulseItem, "id">[] = [];
  const seenPulse = new Set<string>();
  for (const p of (Array.isArray(raw.travelPulse) ? raw.travelPulse : []) as RawPulse[]) {
    const title = cleanText(p?.title, 120);
    const summary = cleanText(p?.summary, 300);
    const sourceIds = validIds(p?.sourceIds, allowed);
    const kind = (["recently_reported", "upcoming_event", "traveller_discussion"] as const).find((k) => k === p?.kind);
    if (!title || !summary || !kind || sourceIds.length === 0) continue;
    const eventDate = isoDate(p?.eventDate);
    const eventInRange = eventDate != null && daysBetween(today, eventDate) >= -30 && daysBetween(today, eventDate) <= RESEARCH_CONFIG.pulseWindowDays;
    if (kind === "upcoming_event" ? !eventInRange || daysBetween(today, eventDate!) < 0 : !(recentlyDated(sourceIds) || eventInRange)) continue;
    const key = canonicalName(title);
    if (seenPulse.has(key)) continue;
    seenPulse.add(key);
    let datedOn: string;
    let freshness: PulseItem["freshness"];
    if (kind === "upcoming_event") {
      datedOn = eventDate!;
      freshness = "upcoming";
    } else {
      const dates = sourceIds.map((id) => byId.get(id)?.publishedAt).filter((d): d is string => d != null);
      if (eventDate) dates.push(eventDate); // a stated event date (may be in the coming days, e.g. a planned closure)
      datedOn = dates.sort().at(-1)!; // eligibility above guarantees at least one date
      freshness = daysBetween(datedOn, today) <= RESEARCH_CONFIG.pulseRecentDays ? "recent" : "earlier";
    }
    eligible.push({ title, summary, kind, eventDate, datedOn, freshness, sourceIds });
  }
  const rank = { upcoming: 0, recent: 1, earlier: 2 } as const;
  eligible.sort((a, b) =>
    rank[a.freshness] - rank[b.freshness] ||
    (a.freshness === "upcoming" ? a.datedOn.localeCompare(b.datedOn) : b.datedOn.localeCompare(a.datedOn)),
  );
  const pulse: PulseItem[] = eligible.slice(0, RESEARCH_CONFIG.maxPulseItems).map((p, i) => ({ id: `pulse-${i + 1}`, ...p }));

  // Keep only sources that something references.
  const used = new Set([...experiences.flatMap((e) => e.sourceIds), ...pulse.flatMap((p) => p.sourceIds)]);
  // Warnings are generated here only — free-text model warnings would be claims without sources.
  const warnings: string[] = [];
  if (experiences.length === 0) warnings.push("Research didn't find enough source-backed experiences for this destination.");

  return {
    researchId: input.researchId,
    destination,
    state,
    coverageStatus: "covered",
    researchedAt,
    expiresAt: new Date(now.getTime() + RESEARCH_CONFIG.cacheTtlMs).toISOString(),
    experiences,
    travelPulse: pulse,
    sources: sources.filter((s) => used.has(s.id)),
    warnings,
    meta: { model: input.model, searchCalls: input.searchCalls, configVersion: RESEARCH_CONFIG.version },
  };
}
