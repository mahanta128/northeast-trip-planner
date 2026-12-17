import Link from "next/link";

/**
 * Rhinotrek 2.0 header. Only links to things that exist today:
 * Destinations, Routes, My trips and Sign in are intentionally absent
 * until those features ship (no dead or misleading navigation).
 * The About link (/#about, which lands on the Endless Journey ribbon) is
 * removed for now; restore it as a <nav aria-label="Main"> after the logo.
 *
 * variant="overlay" floats over the home hero (absolutely positioned) so the
 * hero's sky runs up behind it.
 */
export default function SiteHeader({ variant = "default" }: { variant?: "default" | "overlay" }) {
  const overlay = variant === "overlay";
  return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-20 w-full" : "w-full"}>
      <div className={`mx-auto flex h-16 sm:h-20 ${overlay ? "max-w-[1360px] xl:h-[8.06vw] xl:max-w-none xl:px-[5.9vw]" : "max-w-[1280px]"} items-center justify-between px-5 sm:px-8 lg:px-12`}>
        <Link
          href="/"
          className={`text-[1.6rem] sm:text-[1.85rem] ${overlay ? "xl:text-[2.08vw]" : ""} inline-block py-[9px] font-bold tracking-[-0.03em] leading-none rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 ${
            "text-brand focus-visible:outline-brand"
          }`}
          aria-label="Rhinotrek home"
        >
          rhinotrek.
        </Link>

      </div>
    </header>
  );
}
