import Link from "next/link";
import type { Photo } from "../home/photos";

/** Site footer: affiliate disclosure, privacy link and map data credits. */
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
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <span>
            © Rhinotrek · Northeast India ·{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy</Link>
          </span>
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
        {photos.length > 0 && (
          <p>
            Photos via Wikimedia Commons and Unsplash:{" "}
            {photos.map((p, i) => (
              <span key={p.src}>
                {i > 0 && " · "}
                <a href={p.sourceUrl} className="underline underline-offset-2 hover:text-ink" rel="noopener noreferrer" target="_blank">
                  {p.place.split(" · ")[0]}
                </a>{" "}
                by {p.author} (
                <a href={p.licenseUrl} className="underline underline-offset-2 hover:text-ink" rel="noopener noreferrer" target="_blank">
                  {p.license}
                </a>
                )
              </span>
            ))}
          </p>
        )}
      </div>
    </footer>
  );
}
