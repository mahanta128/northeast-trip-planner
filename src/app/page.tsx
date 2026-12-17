import fs from "node:fs";
import path from "node:path";
import SiteHeader from "./components/site/SiteHeader";
import SiteFooter from "./components/site/SiteFooter";
import HomeHero from "./components/home/HomeHero";
import AskRhyeBar from "./components/home/AskRhyeBar";
import HowItWorks from "./components/home/HowItWorks";
import EndlessJourney from "./components/lens/EndlessJourney";
import StickyPlanJourney from "./components/home/StickyPlanJourney";
import NortheastPulse from "./components/pulse/NortheastPulse";
import { LIVE_PULSE_COMMENTS, LIVE_PULSE_FETCHED_AT } from "./components/pulse/liveFeed";
import { HOME_PHOTOS } from "./components/home/photos";
import { isRhyeEnabled } from "@/lib/flags/rhye";

/** RHYE's transparent render, if present (see public/rhye). The refined copy
 *  (edge-cleaned, see scripts/refine-rhye.py) comes first. */
function findMascot(): string | null {
  for (const file of ["rhye-mascot-refined.png", "rhye-mascot.webp", "rhye-mascot.png"]) {
    if (fs.existsSync(path.join(process.cwd(), "public", "rhye", file))) return `/rhye/${file}`;
  }
  return null;
}

export default function Home() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-surface text-ink">
      <SiteHeader variant="overlay" />
      <main>
        <HomeHero variant="refined" mascot={findMascot()} />
        {isRhyeEnabled() && <AskRhyeBar />}
        {LIVE_PULSE_COMMENTS.length >= 3 && (
          <NortheastPulse
            comments={LIVE_PULSE_COMMENTS}
            fetchedAt={LIVE_PULSE_FETCHED_AT}
            note="Top comments from YouTube travel videos about the Northeast"
          />
        )}
        <HowItWorks cards={false} />
        <EndlessJourney variant="ribbon" />
      </main>
      <StickyPlanJourney />
      <SiteFooter photos={HOME_PHOTOS} />
    </div>
  );
}
