import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import SiteHeader from "../components/site/SiteHeader";
import SiteFooter from "../components/site/SiteFooter";
import HomeHero from "../components/home/HomeHero";
import AskRhyeBar from "../components/home/AskRhyeBar";
import StickyPlanJourney from "../components/home/StickyPlanJourney";
import { HOME_PHOTOS } from "../components/home/photos";
import { isRhyeEnabled } from "@/lib/flags/rhye";

export const metadata: Metadata = {
  title: "Plan a trip — Rhinotrek",
  description: "Plan your Northeast India trip by air, rail and road, reality-checked, with RHYE, your travel companion.",
};

/** RHYE's transparent render, if present (see public/rhye). The refined copy
 *  (edge-cleaned, see scripts/refine-rhye.py) comes first. */
function findMascot(): string | null {
  for (const file of ["rhye-mascot-refined.png", "rhye-mascot.webp", "rhye-mascot.png"]) {
    if (fs.existsSync(path.join(process.cwd(), "public", "rhye", file))) return `/rhye/${file}`;
  }
  return null;
}

/**
 * The trip-planning start page: the former homepage hero, where travellers
 * pick where they're starting from and where they're going. The homepage's
 * "Plan a trip" links land here.
 */
export default function PlanATrip() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-surface text-ink">
      <SiteHeader variant="overlay" />
      <main>
        <HomeHero variant="refined" mascot={findMascot()} />
        {isRhyeEnabled() && <AskRhyeBar />}
      </main>
      <StickyPlanJourney />
      <SiteFooter photos={HOME_PHOTOS} />
    </div>
  );
}
