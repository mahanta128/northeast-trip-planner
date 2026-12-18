"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

export default function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();
  const firstPath = useRef(pathname);

  // A new page always opens at the top. Next keeps the scroll position when the new page is
  // still in view, and Lenis would otherwise carry an unfinished smooth scroll into it.
  useEffect(() => {
    // Leave the first load (and a refresh) to the browser, and #anchor links to their anchor.
    if (pathname === firstPath.current || window.location.hash) return;
    firstPath.current = "";
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    // Respect the system "reduce motion" setting: keep native scrolling.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.25,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      smoothWheel: true,
      // Let inner scroll areas (the Explorer panel, RHYE chat, dropdowns) scroll natively
      // instead of Lenis capturing the wheel for the whole page.
      allowNestedScroll: true,
    });
    lenisRef.current = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    const id = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(id);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return <>{children}</>;
}
