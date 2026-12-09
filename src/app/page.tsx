import SiteHeader from "./components/site/SiteHeader";
import HomeHero from "./components/home/HomeHero";
import HeroIllustration from "./components/home/HeroIllustration";
import AskRhyeBar from "./components/home/AskRhyeBar";
import HowItWorks from "./components/home/HowItWorks";
import AboutRhinotrek from "./components/home/AboutRhinotrek";

export default function Home() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-surface text-ink">
      <SiteHeader />
      <main>
        <HomeHero illustration={<HeroIllustration />} />
        <AskRhyeBar />
        <HowItWorks />
        <AboutRhinotrek />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1280px] flex-col sm:flex-row gap-2 sm:items-center justify-between px-5 sm:px-8 lg:px-12 py-6 text-[12.5px] text-ink-muted">
          <span>© Rhinotrek · Northeast India</span>
          <span>
            Map boundaries:{" "}
            <a href="https://github.com/datameet/maps" className="underline underline-offset-2 hover:text-ink" rel="noopener noreferrer" target="_blank">
              DataMeet India community
            </a>{" "}
            (
            <a href="https://creativecommons.org/licenses/by/4.0/" className="underline underline-offset-2 hover:text-ink" rel="noopener noreferrer" target="_blank">
              CC BY 4.0
            </a>
            ) · Rivers: Natural Earth
          </span>
        </div>
      </footer>
    </div>
  );
}
