import fs from "node:fs";
import path from "node:path";
import SiteHeader from "./components/site/SiteHeader";
import SiteFooter from "./components/site/SiteFooter";
import HomeHero from "./components/home/HomeHero";
import AskRhyeBar from "./components/home/AskRhyeBar";
import HowItWorks from "./components/home/HowItWorks";
import { HOME_PHOTOS } from "./components/home/photos";

/** RHYE's transparent render, if present (see public/rhye). */
function findMascot(): string | null {
  for (const file of ["rhye-mascot.webp", "rhye-mascot.png"]) {
    if (fs.existsSync(path.join(process.cwd(), "public", "rhye", file))) return `/rhye/${file}`;
  }
  return null;
}

export default function Home() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-surface text-ink">
      <SiteHeader variant="overlay" />
      <main>
        <HomeHero mascot={findMascot()} />
        <AskRhyeBar />
        <HowItWorks />
      </main>
      <SiteFooter photos={HOME_PHOTOS} />
    </div>
  );
}
