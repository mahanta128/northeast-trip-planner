/**
 * RHYE chatbot feature flag (server-side only; never NEXT_PUBLIC_).
 *
 * RHYE_ENABLED=true turns the RHYE chat back on: the homepage "Need a little
 * guidance?" bar, the Explorer's floating RHYE button, the "Ask RHYE" card on
 * trip results, and the /api/rhye route. Anything else, or unset, keeps it off.
 *
 * Only the chat is gated. Itinerary generation, Field Notes, travel research
 * and other AI features don't read this flag.
 *
 * Where it's read: /api/rhye and /explore read it on every request; the
 * homepage is pre-rendered, so it reads it at build time (on Vercel, changing
 * an environment variable takes effect on the next deployment anyway).
 */
export function isRhyeEnabled(): boolean {
  return process.env.RHYE_ENABLED?.trim().toLowerCase() === "true";
}
