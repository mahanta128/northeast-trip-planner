import Script from "next/script";

/**
 * Travelpayouts Drive (affiliate link switching), loaded once on every page
 * from the root layout.
 *
 * The inline loader below is the snippet Travelpayouts issued, with one
 * addition: it skips injecting the Drive script if it is already in the
 * document, so it can never load twice.
 *
 * next/script with "afterInteractive" injects it on the client after
 * hydration, so it neither blocks the first render nor causes hydration
 * mismatches, and the `id` makes Next.js run it only once across client-side
 * navigation. Attributes on the wrapper are copied verbatim from the original
 * snippet (they tell WordPress/Cloudflare optimisers not to defer the script
 * and have no effect here).
 */
const DRIVE_SRC = "https://emrldco.com/NjE1NDYx.js?t=615461";

const LOADER = `(function () {
  if (document.querySelector('script[src="${DRIVE_SRC}"]')) return;
  var script = document.createElement("script");
  script.async = 1;
  script.setAttribute("data-cmp-ab","2");
  script.src = '${DRIVE_SRC}';
  document.head.appendChild(script);
})();`;

// Original wrapper attributes, passed through to the <script> element by next/script.
const ORIGINAL_ATTRIBUTES = {
  nowprocket: "",
  "data-noptimize": "1",
  "data-cfasync": "false",
  "data-wpfc-render": "false",
  "seraph-accel-crit": "1",
  "data-no-defer": "1",
  "data-cmp-ab": "2",
};

export default function TravelpayoutsDrive() {
  return (
    <Script id="travelpayouts-drive" strategy="afterInteractive" {...ORIGINAL_ATTRIBUTES}>
      {LOADER}
    </Script>
  );
}
