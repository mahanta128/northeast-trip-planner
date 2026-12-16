import type { MetadataRoute } from "next";

/** Lets phones add Rhinotrek to the home screen and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rhinotrek — Explore Northeast India",
    short_name: "Rhinotrek",
    description: "Plan journeys across the eight Northeast states — by air, rail and road.",
    start_url: "/",
    display: "standalone",
    background_color: "#EEF2F4",
    theme_color: "#EEF2F4",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
