import SiteHeader from "./components/site/SiteHeader";
import SiteFooter from "./components/site/SiteFooter";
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
      <SiteFooter />
    </div>
  );
}
