import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteHeader from "../components/site/SiteHeader";
import SiteFooter from "../components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy and affiliate disclosure — Rhinotrek",
  description: "What information Rhinotrek processes, which services it uses, and how affiliate links work on the site.",
};

const UPDATED = "11 December 2026";
const CONTACT_EMAIL = "support@rhinotrek.in";

function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 border-t border-line pt-7">
      <h2 className="text-[1.15rem] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-muted [&_strong]:font-semibold [&_strong]:text-ink">{children}</div>
    </section>
  );
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="text-brand underline underline-offset-2">{children}</a>;
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen w-full bg-surface text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-[720px] px-5 pb-20 pt-6 sm:px-8">
        <h1 className="text-[2rem] font-bold leading-tight tracking-[-0.03em] text-ink">Privacy and affiliate disclosure</h1>
        <p className="mt-2 text-[14px] text-ink-muted">Last updated {UPDATED}</p>
        <p className="mt-5 text-[15px] leading-relaxed text-ink-muted">
          Rhinotrek helps you explore and plan trips in Northeast India. You don&apos;t need an account, and Rhinotrek doesn&apos;t
          ask for your name, email address or phone number. This page explains what information is processed when you use the
          site, which outside services are involved, and how affiliate links work.
        </p>

        <nav aria-label="On this page" className="mt-6 rounded-2xl border border-line bg-workspace px-5 py-4 text-[14px]">
          <ul className="space-y-1.5">
            <li><a className="text-brand underline-offset-2 hover:underline" href="#affiliate-disclosure">Affiliate disclosure</a></li>
            <li><a className="text-brand underline-offset-2 hover:underline" href="#what-you-enter">Trip details and RHYE messages</a></li>
            <li><a className="text-brand underline-offset-2 hover:underline" href="#services">Services Rhinotrek uses</a></li>
            <li><a className="text-brand underline-offset-2 hover:underline" href="#cookies">Cookies and storage</a></li>
            <li><a className="text-brand underline-offset-2 hover:underline" href="#choices">Your choices</a></li>
            <li><a className="text-brand underline-offset-2 hover:underline" href="#contact">Contact</a></li>
          </ul>
        </nav>

        <div className="mt-8 space-y-8">
          <Section id="affiliate-disclosure" title="Affiliate disclosure">
            <p>
              Rhinotrek is a member of the <strong>Travelpayouts</strong> affiliate network. A Travelpayouts script on every page
              automatically turns some links to travel companies (for example hotel, flight, tour or review sites) into affiliate
              links. If you click one and then book, Rhinotrek may earn a commission. <strong>You don&apos;t pay anything extra.</strong>
            </p>
            <p>
              This can include links to sources shown with RHYE&apos;s experience research. Converted links are marked as
              sponsored in the page code. Commissions don&apos;t affect what Rhinotrek shows you: research results, itineraries and
              travel advice aren&apos;t chosen, ranked or changed based on affiliate partners.
            </p>
          </Section>

          <Section id="what-you-enter" title="Trip details and RHYE messages">
            <p>
              <strong>Journey and trip details.</strong> When you search or create a trip, the details you choose (where you&apos;re
              starting from, your destination, and optionally dates, number of travellers and budget) are placed in the page
              address so the page can be shared or reloaded. To build an itinerary they are sent to Rhinotrek&apos;s server and to
              OpenAI. Rhinotrek doesn&apos;t save itineraries.
            </p>
            <p>
              <strong>Flights, hotels and places.</strong> Only when you search flights or hotels, Rhinotrek&apos;s server sends
              SerpApi the search you chose: for flights, the airports for your departure city and destination, your dates, number
              of travellers and cabin; for hotels, your destination, check-in date, nights and guests. Opening Experiences sends
              SerpApi your destination to list places from Google Maps. SerpApi gets these results from Google. Your IP address
              isn&apos;t sent. Results are saved for a few hours (flights), a day (hotels) or a week (places) so repeat searches
              load faster.
            </p>
            <p>
              <strong>Train timetables.</strong> To show trains, Rhinotrek&apos;s server sends the departure city you typed, the
              railway stations for your destination and a journey date (your trip&apos;s start date if you set one) to RailCore.
              Your IP address isn&apos;t sent. Results are saved for up to a week so repeat searches load faster.
            </p>
            <p>
              <strong>Messages to RHYE.</strong> What you type to RHYE, with the trip you&apos;re looking at, is sent to OpenAI to
              generate a reply. Rhinotrek doesn&apos;t save conversations. Please don&apos;t share personal details such as contact,
              identity or payment information with RHYE.
            </p>
            <p>
              <strong>Experience research.</strong> Researching experiences sends only the destination and its state to OpenAI,
              which searches the public web. The results contain public travel information, not information about you, and are
              saved for about a day so others researching the same place get them instantly. A record of each research run is
              kept for quality checks.
            </p>
          </Section>

          <Section id="services" title="Services Rhinotrek uses">
            <ul className="list-disc space-y-2.5 pl-5">
              <li>
                <strong>Vercel</strong> hosts the site. Like any web host, it processes request data such as your IP address and
                browser type to deliver pages and protect the service. Rhinotrek also uses Vercel Web Analytics, which counts page
                views without cookies. <Ext href="https://vercel.com/legal/privacy-notice">Vercel privacy notice</Ext>
              </li>
              <li>
                <strong>OpenAI</strong> generates itineraries, RHYE replies and experience research from the information described
                above. <Ext href="https://openai.com/policies/privacy-policy/">OpenAI privacy policy</Ext>
              </li>
              <li>
                <strong>CARTO</strong> provides the map backgrounds. Your browser downloads map images directly from CARTO, which
                receives your IP address. <Ext href="https://carto.com/privacy">CARTO privacy notice</Ext>
              </li>
              <li>
                <strong>Upstash</strong> (Redis database, Mumbai region) stores saved research and search results for up to a week and the counters
                that limit how often research can run. For those limits it stores a scrambled (hashed) form of your IP address,
                never the address itself, and deletes it automatically within about two hours.
              </li>
              <li>
                <strong>Supabase</strong> (database, Mumbai region) keeps the record of research runs. It holds public travel
                information only, nothing about you.
              </li>
              <li>
                <strong>SerpApi</strong> provides flight, hotel and place results from Google Flights, Google Hotels and Google
                Maps. It receives only the search details described above, never anything that identifies you.{" "}
                <Ext href="https://serpapi.com/legal">SerpApi legal and privacy</Ext>
              </li>
              <li>
                <strong>Travelpayouts</strong> runs the affiliate script described above. It loads from <code>emrldco.com</code> on
                every page and receives the address of each page you visit, which can include the journey details in it. When you
                click an affiliate link, Travelpayouts and the travel company use cookies or similar technology to record the
                referral. <Ext href="https://www.travelpayouts.com/legal/privacy-policy/">Travelpayouts privacy policy</Ext>
              </li>
              <li>
                <strong>RailCore</strong> provides the train timetables and fares. It receives only the journey details described
                above, never anything that identifies you. <Ext href="https://railcore.tech/privacy">RailCore privacy policy</Ext>
              </li>
            </ul>
            <p>Some of these services may process data outside India.</p>
          </Section>

          <Section id="cookies" title="Cookies and storage">
            <p>
              Rhinotrek&apos;s own code doesn&apos;t set cookies or save anything in your browser&apos;s storage. Cookies and
              similar identifiers can come from Travelpayouts and from the travel sites you reach through affiliate links. Each
              of those services&apos; own policies apply.
            </p>
          </Section>

          <Section id="choices" title="Your choices">
            <p>
              Rhinotrek works without the affiliate script: you can block third-party scripts or cookies in your browser or with
              a content blocker and still use every feature. You can also avoid affiliate tracking by going to a travel
              company&apos;s website directly instead of clicking a link.
            </p>
            <p>
              Because Rhinotrek has no accounts and doesn&apos;t keep personal information linked to you, there is normally no
              personal record to access or delete. For data held by the services above, use the contact options in their
              policies.
            </p>
          </Section>

          <Section id="contact" title="Contact">
            <p>
              For questions about privacy, this page or affiliate links, or to ask about information relating to you, email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand underline underline-offset-2">{CONTACT_EMAIL}</a>.
            </p>
          </Section>

          <Section title="Changes to this page">
            <p>If the way Rhinotrek handles information changes, this page will be updated and the date above changed.</p>
          </Section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
