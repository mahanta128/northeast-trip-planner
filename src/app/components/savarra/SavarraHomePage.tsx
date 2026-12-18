import SiteFooter from "../site/SiteFooter";
import SavarraHome from "./SavarraHome";
import NortheastPulse from "../pulse/NortheastPulse";
import { LIVE_PULSE_COMMENTS, LIVE_PULSE_FETCHED_AT } from "../pulse/liveFeed";
import { LENS_ACCOUNTS, LENS_FETCHED_AT, LENS_POSTS, type LensPost } from "../lens/types";
import { HERO_PHOTO } from "../home/photos";

/**
 * Three Instagram posts for "Why the Northeast captivates": the most-liked
 * photo posts in the snapshot, one per state so the three cards show three
 * different places.
 */
function pickPosts(posts: LensPost[], count = 3): LensPost[] {
  const ranked = [...posts].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
  const picked: LensPost[] = [];
  const states = new Set<string>();
  for (const p of ranked) {
    if (states.has(p.state)) continue;
    picked.push(p);
    states.add(p.state);
    if (picked.length === count) break;
  }
  return picked;
}

/**
 * The full homepage (rendered at / and at /design-lab/savarra-home), after the MotionSites "Savarra" layout: Dzükou hero → dark
 * prologue with RHYE and The Northeast Pulse → "Why the Northeast captivates"
 * with Instagram posts. Trip planning (the former homepage hero) is at
 * /plan-a-trip, linked from every "Plan a trip" button.
 */
export default function SavarraHomePage() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-surface text-ink">
      <main>
        <SavarraHome
          posts={pickPosts(LENS_POSTS)}
          postsFetchedAt={LENS_FETCHED_AT}
          postsAccounts={LENS_ACCOUNTS}
          pulse={
            LIVE_PULSE_COMMENTS.length >= 3 ? (
              <NortheastPulse
                comments={LIVE_PULSE_COMMENTS}
                fetchedAt={LIVE_PULSE_FETCHED_AT}
                note="Top comments from YouTube travel videos about the Northeast"
              />
            ) : null
          }
        />
      </main>
      <SiteFooter photos={[HERO_PHOTO]} />
    </div>
  );
}
