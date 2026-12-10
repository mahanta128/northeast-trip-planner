/**
 * RHYE Intelligence Engine — research result types.
 *
 * Designed to be stored later as rows (Supabase/Postgres: research_runs,
 * sources, experiences, pulse_items) without reshaping: every entity has a
 * stable id, explicit dates and references by id.
 */

export const EXPERIENCE_CATEGORIES = ["nature", "culture", "adventure", "food", "offbeat", "events"] as const;
export type ExperienceCategory = (typeof EXPERIENCE_CATEGORIES)[number];

/** What kind of evidence the item rests on. Never "trending" in V1 (no reliable trend metric). */
export const EVIDENCE_KINDS = ["established", "recently_reported", "upcoming_event", "traveller_discussion"] as const;
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

/**
 * Computed on the server from the cited sources, never chosen by the model:
 * - corroborated: cited by 2+ independent (different-domain) non-social sources
 * - single_source: one independent non-social source
 * - traveller_report: only social/anecdotal sources
 * - uncertain: sources conflict, as flagged in research
 */
export type VerificationStatus = "corroborated" | "single_source" | "traveller_report" | "uncertain";

/** Source trust tiers: 1 official · 2 news / established travel publication · 3 blog / independent · 4 social / anecdotal. */
export type SourceTier = 1 | 2 | 3 | 4;
export type SourceType = "official" | "news_publication" | "blog_independent" | "social_anecdotal";

export interface ResearchSource {
  id: string;
  title: string;
  url: string;
  /** Hostname-derived unless the research reported the publisher name. */
  publisher: string;
  sourceType: SourceType;
  tier: SourceTier;
  /** Publication date stated on the source (yyyy-mm-dd), as reported by research. Null when not shown. Never the retrieval date. */
  publishedAt: string | null;
  /** When Rhinotrek retrieved it (ISO). */
  retrievedAt: string;
}

export interface Experience {
  id: string;
  name: string;
  /** Normalised key used for de-duplication (aliases folded). */
  canonicalName: string;
  /** Locality as reported, e.g. "Sohra". */
  destination: string;
  state: string;
  category: ExperienceCategory;
  kind: EvidenceKind;
  shortDescription: string;
  whyVisit: string;
  practicalTips: string[];
  seasonalConsiderations: string | null;
  /** Only from Rhinotrek's verified place list. `approximate` = the locality's position, not the exact spot. */
  coordinates: { lat: number; lng: number; approximate: boolean; basis: string } | null;
  sourceIds: string[];
  verificationStatus: VerificationStatus;
  /** Present when sources disagree. */
  uncertaintyNote: string | null;
  lastResearchedAt: string;
}

export interface PulseItem {
  id: string;
  title: string;
  summary: string;
  kind: Exclude<EvidenceKind, "established">;
  /** Date of the reported event (yyyy-mm-dd) when stated; distinct from publication date. */
  eventDate: string | null;
  /**
   * The date this item is placed and labelled by (yyyy-mm-dd): the event date
   * for upcoming events; otherwise the latest of the sources' publication
   * dates and a past event date. Never a retrieval date.
   */
  datedOn: string;
  /** upcoming: a future event. recent: dated within the last ~3 months. earlier: older, may be out of date. */
  freshness: "upcoming" | "recent" | "earlier";
  sourceIds: string[];
}

export type CoverageStatus = "pilot" | "not_in_pilot" | "state_not_covered" | "unknown_destination";

export interface ResearchResult {
  researchId: string;
  destination: string;
  state: string;
  coverageStatus: "pilot";
  researchedAt: string;
  expiresAt: string;
  experiences: Experience[];
  travelPulse: PulseItem[];
  sources: ResearchSource[];
  warnings: string[];
  /** Model and limits used, for traceability. */
  meta: { model: string; searchCalls: number; configVersion: string };
}

export interface CoverageCheck {
  status: CoverageStatus;
  destination: string | null;
  state: string | null;
  message: string;
}

/** Streamed to the client (NDJSON) while research runs. Stages are real workflow steps. */
export type ResearchStage = "checking" | "waiting" | "discovering" | "extracting" | "organising";
export type ResearchEvent =
  | { type: "stage"; stage: ResearchStage }
  | { type: "result"; result: ResearchResult; cached: boolean }
  | { type: "error"; error: string; code: string };
