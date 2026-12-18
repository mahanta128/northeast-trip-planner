import Link from "next/link";
import type { Photo } from "../home/photos";
import FooterCredits from "./FooterCredits";

/** Site footer: affiliate disclosure, contact email, privacy link, and photo and map credits behind a "Credits" toggle. */
export default function SiteFooter({ photos = [] }: { photos?: Photo[] }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-5 py-6 text-[12.5px] text-ink-muted sm:px-8 lg:px-12">
        <p>
          Some links to travel sites are affiliate links: if you book through them, Rhinotrek may earn a commission at no extra cost to you.{" "}
          <Link href="/privacy#affiliate-disclosure" className="underline underline-offset-2 hover:text-ink">
            Affiliate disclosure
          </Link>
        </p>
        <p>
          Contact us:{" "}
          <a href="mailto:support@rhinotrek.in" className="underline underline-offset-2 hover:text-ink">
            support@rhinotrek.in
          </a>
        </p>
        <FooterCredits photos={photos} />
      </div>
    </footer>
  );
}
