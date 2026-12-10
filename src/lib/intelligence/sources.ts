import type { SourceTier, SourceType } from "./types";

/** Only http(s) URLs with a real hostname are ever shown or linked. */
export function normalizeSourceUrl(raw: string): string | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (!u.hostname.includes(".") || u.username || u.password) return null;
  for (const k of [...u.searchParams.keys()]) {
    if (/^utm_|^fbclid$|^gclid$/i.test(k)) u.searchParams.delete(k);
  }
  u.hash = u.hash.startsWith("#page=") ? u.hash : "";
  return u.toString();
}

export function hostnameOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, "").replace(/^rc-www\./, ""); } catch { return ""; }
}

/** Approximate registrable domain (last two labels; three for gov.in / co.in style suffixes). Used for independence checks. */
export function registrableDomain(url: string): string {
  const parts = hostnameOf(url).split(".");
  const twoLevel = /^(gov|nic|co|org|ac|net|edu)$/.test(parts[parts.length - 2] ?? "") && (parts[parts.length - 1] ?? "").length === 2;
  return parts.slice(twoLevel ? -3 : -2).join(".");
}

const OFFICIAL = [/\.gov\.in$/, /\.nic\.in$/, /(^|\.)meghalayatourism\.in$/, /(^|\.)incredibleindia\.(org|gov\.in)$/, /(^|\.)tourism\.gov\.in$/, /(^|\.)indianrailways\.gov\.in$/, /(^|\.)irctc\.co\.in$/];
const NEWS = [
  "thehindu.com", "indianexpress.com", "hindustantimes.com", "timesofindia.indiatimes.com", "indiatimes.com", "ndtv.com",
  "thewire.in", "scroll.in", "theshillongtimes.com", "highlandpost.com", "eastmojo.com", "nenow.in", "sentinelassam.com",
  "telegraphindia.com", "livemint.com", "deccanherald.com", "news18.com", "indiatoday.in", "bbc.com", "bbc.co.uk",
  "theguardian.com", "nytimes.com", "apnews.com", "reuters.com", "aljazeera.com", "northeasttoday.in", "nenow.in", "assamtribune.com", "eastmojo.com", "cntraveller.in", "cntraveler.com", "lonelyplanet.com", "natgeotraveller.in",
  "nationalgeographic.com", "outlookindia.com", "outlooktraveller.com", "travelandleisureasia.com", "atlasobscura.com",
];
const SOCIAL = ["reddit.com", "youtube.com", "youtu.be", "instagram.com", "facebook.com", "x.com", "twitter.com", "quora.com", "tripadvisor.com", "tripadvisor.in", "threads.net", "tiktok.com"];

const match = (host: string, list: string[]) => list.some((d) => host === d || host.endsWith(`.${d}`));

/** Deterministic trust tier from the domain. Authority ≠ currency: dates are judged separately. */
export function classifySource(url: string): { tier: SourceTier; sourceType: SourceType } {
  const host = hostnameOf(url);
  if (OFFICIAL.some((r) => r.test(host)) || host.endsWith(".gov")) return { tier: 1, sourceType: "official" };
  if (match(host, NEWS)) return { tier: 2, sourceType: "news_publication" };
  if (match(host, SOCIAL)) return { tier: 4, sourceType: "social_anecdotal" };
  return { tier: 3, sourceType: "blog_independent" };
}
