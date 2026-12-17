import snapshot from "./pulseFeed.json";
import { toPulseComment, type PulseComment, type RawYouTubeComment } from "./types";

/**
 * Real YouTube comments for The Northeast Pulse, from the reviewed snapshot
 * written by scripts/fetch-pulse-comments.mjs (Monid free endpoints, $0).
 * Every record passes through toPulseComment, which cleans the text, keeps
 * only the eight states and accepts only https YouTube links.
 */
export const LIVE_PULSE_COMMENTS: PulseComment[] = (snapshot.comments as RawYouTubeComment[])
  .map(toPulseComment)
  .filter((c): c is PulseComment => c !== null);

/** When the snapshot was taken; relative times ("6 mo ago") count from here. */
export const LIVE_PULSE_FETCHED_AT: string = snapshot.fetchedAt;
