import Link from "next/link";

/**
 * Rhinotrek 2.0 header. Only links to things that exist today:
 * Destinations, Routes, My trips and Sign in are intentionally absent
 * until those features ship (no dead or misleading navigation).
 */
export default function SiteHeader() {
  return (
    <header className="w-full">
      <div className="mx-auto flex h-16 sm:h-20 max-w-[1280px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="text-[1.6rem] sm:text-[1.85rem] font-bold tracking-[-0.03em] text-brand leading-none rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          aria-label="Rhinotrek home"
        >
          rhinotrek.
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/#about"
            className="rounded-full px-3 py-2 text-[15px] text-ink hover:text-brand transition-colors focus-visible:outline-2 focus-visible:outline-brand"
          >
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}
