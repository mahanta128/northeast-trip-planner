import Link from "next/link";

/**
 * Rhinotrek 2.0 header. Only links to things that exist today:
 * Destinations, Routes, My trips and Sign in are intentionally absent
 * until those features ship (no dead or misleading navigation).
 *
 * variant="overlay" sits on top of a full-bleed photo (the home hero):
 * absolutely positioned, white text.
 */
export default function SiteHeader({ variant = "default" }: { variant?: "default" | "overlay" }) {
  const overlay = variant === "overlay";
  return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-20 w-full" : "w-full"}>
      <div className="mx-auto flex h-16 sm:h-20 max-w-[1280px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link
          href="/"
          className={`text-[1.6rem] sm:text-[1.85rem] font-bold tracking-[-0.03em] leading-none rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 ${
            overlay ? "text-white focus-visible:outline-white" : "text-brand focus-visible:outline-brand"
          }`}
          aria-label="Rhinotrek home"
        >
          rhinotrek.
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/#about"
            className={`rounded-full px-3 py-2 text-[15px] transition-colors focus-visible:outline-2 ${
              overlay ? "text-white/90 hover:text-white focus-visible:outline-white" : "text-ink hover:text-brand focus-visible:outline-brand"
            }`}
          >
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}
