/**
 * Data contract for The Northeast Pulse.
 *
 * Today the section renders illustrative sample comments. A later sprint will
 * fill the same shape from the Monid API (YouTube comments), mapped through
 * `toPulseComment`, so the component never sees provider-specific fields.
 */

export const NE_STATES = [
  "Arunachal Pradesh",
  "Assam",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Sikkim",
  "Tripura",
] as const;

export type NortheastState = (typeof NE_STATES)[number];

export interface PulseComment {
  /** Stable id: the YouTube comment id once the feed is live. */
  id: string;
  /** The comment exactly as written. Rendered as plain text only, never as HTML. */
  text: string;
  /** State the comment is about, shown as the card's label. */
  state: NortheastState;
  /** Optional place within the state, e.g. "Tawang". */
  place?: string;
  /** Commenter's public YouTube handle, without the "@". */
  author?: string;
  source: "youtube";
  /** Link to the comment or its video. Only https YouTube URLs are kept. */
  url?: string;
  /** Title of the video the comment was left on. */
  videoTitle?: string;
  /** ISO 8601 publication date of the comment. */
  publishedAt?: string;
  likeCount?: number;
  /** True for sample copy written for design review; shown on the card. */
  illustrative?: boolean;
}

export interface PulseFeed {
  comments: PulseComment[];
  provider: "sample" | "monid";
  /** ISO 8601 time the feed was assembled. */
  fetchedAt: string;
}

/** Raw fields a provider such as Monid is expected to return for one comment. */
export interface RawYouTubeComment {
  id: string;
  text: string;
  state: string;
  place?: string | null;
  author?: string | null;
  url?: string | null;
  videoTitle?: string | null;
  publishedAt?: string | null;
  likeCount?: number | null;
}

const MAX_TEXT = 240;

function isNortheastState(s: string): s is NortheastState {
  return (NE_STATES as readonly string[]).includes(s);
}

/** Keeps only https links on youtube.com or youtu.be. */
export function safeYouTubeUrl(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (u.protocol !== "https:") return undefined;
    if (host !== "youtube.com" && host !== "youtu.be") return undefined;
    return u.toString();
  } catch {
    return undefined;
  }
}

/** Strips control characters, collapses whitespace and caps the length. */
export function cleanText(raw: string): string {
  const flat = raw.replace(/[\u0000-\u001F\u007F​-‏‪-‮]/g, " ").replace(/\s+/g, " ").trim();
  return flat.length > MAX_TEXT ? `${flat.slice(0, MAX_TEXT - 1).trimEnd()}…` : flat;
}

/** Maps one provider record to a PulseComment, or null when it cannot be shown. */
export function toPulseComment(raw: RawYouTubeComment): PulseComment | null {
  const text = cleanText(raw.text ?? "");
  if (!text || !isNortheastState(raw.state)) return null;
  const date = raw.publishedAt ? new Date(raw.publishedAt) : null;
  return {
    id: raw.id,
    text,
    state: raw.state,
    place: raw.place ? cleanText(raw.place) : undefined,
    author: raw.author ? cleanText(raw.author).replace(/^@/, "").slice(0, 40) || undefined : undefined,
    source: "youtube",
    url: safeYouTubeUrl(raw.url),
    videoTitle: raw.videoTitle ? cleanText(raw.videoTitle) : undefined,
    publishedAt: date && !Number.isNaN(date.getTime()) ? date.toISOString() : undefined,
    likeCount: typeof raw.likeCount === "number" && raw.likeCount >= 0 ? Math.floor(raw.likeCount) : undefined,
  };
}
