/**
 * Shared CARTO basemap config for every Leaflet map.
 *
 * CARTO raster basemaps need an API key (?key=…); without one, tiles show an
 * "API KEY REQUIRED" watermark. NEXT_PUBLIC_ values are inlined at build time.
 * If the key is missing the map still renders (watermarked).
 */
const CARTO_API_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();

export const CARTO_POSITRON_URL =
  "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" +
  (CARTO_API_KEY ? `?key=${encodeURIComponent(CARTO_API_KEY)}` : "");

export const CARTO_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OSM</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank">CARTO</a>';

if (!CARTO_API_KEY && process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
  console.warn("Map: NEXT_PUBLIC_CARTO_API_KEY is not set; CARTO basemap tiles will show a watermark.");
}
