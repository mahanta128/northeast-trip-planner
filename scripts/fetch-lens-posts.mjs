#!/usr/bin/env node
/**
 * Experiment for "The Northeast, through your lens": collects public Instagram
 * posts through Monid's free Simple Free Tools endpoint /free/instagram/posts
 * (provider "sft", $0 per call, every run capped with maxCost: 0).
 *
 * The endpoint is account-based only (a handle in, up to 36 latest posts out):
 * no hashtag, keyword or location search, no pagination. So this reads a short
 * curated list of accounts, then keeps photo posts (image or carousel) whose
 * caption names a Northeast place, and ranks them by actual likes.
 *
 * Saves metadata only (creator, caption excerpt, likes, date, post URL). It
 * never downloads or stores the images: those stay on Instagram.
 *
 * Usage: node scripts/fetch-lens-posts.mjs            fetch (one free call per handle)
 *        node scripts/fetch-lens-posts.mjs --reuse    re-filter Monid's stored runs, no new calls
 * Reads MONID_API_KEY from .env.local (never printed).
 */
import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const KEY = process.env.MONID_API_KEY;
if (!KEY) { console.error("MONID_API_KEY is not set in .env.local"); process.exit(1); }

const API = "https://api.monid.ai/v1";
const TAG = "northeast-lens";
const OUT = path.join(process.cwd(), "src/app/components/lens/lensFeed.json");
const NOW = Date.now();
const SIX_MONTHS = 183 * 24 * 3600 * 1000;

/** Accounts to read: national and state tourism, regional creators. Unknown handles answer 404 at $0. */
const HANDLES = [
  "incredibleindia", "tourismgoi",
  "assamtourism", "arunachaltourism", "meghalaya.tourism", "nagalandtourism",
  "sikkimtourism", "manipurtourism", "mizoramtourism", "tripuratourism",
  "hikewithpk", "discoverindia.travel", "thee_partha_pratim_bora", "northeastindia",
  // Round 2 (17 Dec 2026): any Northeast photography, ranked by likes.
  "northeast_india_tourism", "northeastindiatourism", "northeast.india", "the_northeast_india", "explore_northeast_india",
  "northeastindiadiaries", "northeast_diaries", "assam_tourism", "assamtourismofficial", "meghalayatourismofficial",
  "meghalaya_tourism", "arunachal_tourism", "sikkim_tourism", "sikkimtourismofficial", "nagaland_tourism",
  "kaziranga_national_park", "natgeotravellerindia", "lonelyplanetindia", "outlooktraveller", "cntraveller_india",
];

/** Place names that pin a caption to one state. */
const STATES = {
  "Arunachal Pradesh": ["arunachal", "tawang", "ziro", "sela pass", "dirang", "bomdila", "mechuka", "menchuka", "anini", "dibang", "namdapha", "itanagar", "pasighat", "walong", "roing", "mayodia", "sangti valley", "sangti"],
  "Assam": ["assam", "guwahati", "kaziranga", "majuli", "kamakhya", "jorhat", "tezpur", "brahmaputra", "manas national", "sivasagar", "dibrugarh", "haflong", "pobitora", "umananda"],
  "Manipur": ["manipur", "imphal", "loktak lake", "loktak", "moirang", "ukhrul", "keibul lamjao", "shirui", "sendra"],
  "Meghalaya": ["meghalaya", "shillong", "cherrapunji", "cherrapunjee", "sohra", "dawki", "mawlynnong", "umngot", "living root", "root bridge", "nongriat", "laitlum", "mawsynram", "shnongpdeng", "krang suri", "nohkalikai"],
  "Mizoram": ["mizoram", "aizawl", "reiek", "champhai", "tam dil", "vantawng", "phawngpui", "hmuifang"],
  "Nagaland": ["nagaland", "kohima", "dzukou", "dzükou", "hornbill festival", "hornbill", "khonoma", "mokokchung", "kisama", "japfu", "mon district", "longwa"],
  "Sikkim": ["sikkim", "gangtok", "lachung", "lachen", "yumthang", "nathula", "nathu la", "tsomgo", "changu", "pelling", "zuluk", "gurudongmar", "kanchenjunga", "khangchendzonga", "ravangla", "rumtek"],
  "Tripura": ["tripura", "agartala", "neermahal", "unakoti", "udaipur tripura", "jampui", "ujjayanta"],
};
/** Event, trade, advertising and meme captions: not travel photography. */
const NOT_PHOTOGRAPHY = /\b(sponsored|paid partnership|#ad\b|book now|discount|% ?off|offer ends|giveaway|contest|conclave|pavilion|b2b|award|meeting|summit|inaugurat|webinar|press|announc|meme|guess (this|the)|quiz|happy (diwali|new year|holi)|wishes|tender|recruit|pray for|reopen|competition|fly with|nights? ?\/ ?\d+ ?days|tour package)/i;

/** Reviewed by hand: posts and accounts that pass the filters but are not travel photography. */
const EXCLUDE_CREATORS = {
  nagalandunited: "football club news",
  methaabu: "official diplomatic roundtable",
  "meghalaya.tourism": "personal account, not the official tourism account; locations only as hashtags",
};
const EXCLUDE_IDS = {
  DgwgwtokiKG: "VIP guest felicitation",
  Dg7kQxdEudQ: "festival thank-you notice",
  DgW3nRqI0g_: "commercial launch of luxury tents (advertising)",
  DghuhUxI6Ke: "craft bazaar event promotion",
  BWj2K_bgY59: "Instagram embed unavailable (embedding off or post removed)",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const auth = { Authorization: `Bearer ${KEY}` };

async function run(handle) {
  const res = await fetch(`${API}/run`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ provider: "sft", endpoint: "/free/instagram/posts", input: { body: { handle, limit: 36 } }, maxCost: 0, tag: TAG }),
  });
  let data = await res.json().catch(() => null);
  if (!res.ok && res.status !== 202) throw new Error(`${handle}: HTTP ${res.status} ${data?.message ?? ""}`.trim());
  const started = Date.now();
  while (data && (data.status === "RUNNING" || data.status === "READY")) {
    if (Date.now() - started > 150_000) throw new Error(`${handle}: timed out`);
    await sleep(4000);
    data = await (await fetch(`${API}/runs/${data.runId}`, { headers: auth })).json().catch(() => null);
  }
  return finish(handle, data);
}

function finish(handle, data) {
  if (!data || data.status !== "COMPLETED") throw new Error(`${handle}: run ${data?.status ?? "unknown"}`);
  const cost = data.cost?.value ?? 0;
  if (cost !== 0) throw new Error(`${handle}: unexpected cost ${cost}`);
  if (data.providerResponse?.httpStatus >= 300) return { handle, status: data.providerResponse.httpStatus, posts: [] };
  return { handle, status: 200, posts: data.output?.posts ?? [] };
}

async function reuse() {
  const list = await (await fetch(`${API}/runs?tag=${TAG}&limit=100`, { headers: auth })).json();
  const runs = (list.items ?? list.runs ?? list.data ?? []).filter((r) => r.status === "COMPLETED");
  const out = [];
  for (const r of runs) {
    const full = await (await fetch(`${API}/runs/${r.runId}`, { headers: auth })).json();
    const handle = full.input?.body?.handle;
    if (handle && !out.some((o) => o.handle === handle)) out.push(finish(handle, full));
  }
  return out;
}

function stateOf(text) {
  // Any Northeast photo counts: places named in words or as #hashtags (but not @mentions).
  const t = text.toLowerCase().replace(/@[\p{L}\p{N}_.]+/gu, " ");
  const hits = Object.entries(STATES).filter(([, places]) => places.some((p) => t.includes(p) || t.includes("#" + p.replace(/ /g, ""))));
  if (hits.length > 1 || (hits.length === 0 && /north ?-?east(ern)? ?india|#northeast|seven sisters/.test(t)))
    return { state: "Northeast India", place: "Northeast India" };
  if (hits.length === 0) return null;
  const [state, places] = hits[0];
  // Prefer the most specific place (anything after the state's own name).
  const found = places.slice(1).filter((p) => t.includes(p) || t.includes("#" + p.replace(/ /g, ""))).sort((a, b) => t.indexOf(a) - t.indexOf(b) || b.length - a.length);
  const place = found[0] ?? state;
  return { state, place };
}

const titleCase = (s) => s.replace(/\b\p{L}/gu, (c) => c.toUpperCase());

async function main() {
  // Stored runs are re-read for free; only handles never read are fetched (one free call each).
  const results = await reuse();
  if (!process.argv.includes("--reuse")) {
    const todo = HANDLES.filter((h) => !results.some((r) => r.handle === h));
    for (let i = 0; i < todo.length; i += 4) {
      await Promise.all(todo.slice(i, i + 4).map(async (h) => {
        try { const r = await run(h); results.push(r); console.log(`${h}: ${r.status === 200 ? `${r.posts.length} posts` : `HTTP ${r.status} (not found or private)`}`); }
        catch (e) { console.log(`${h}: ${e.message}`); }
      }));
    }
  }
  const seen = new Set();
  const rows = [];
  let total = 0, videos = 0, offTopic = 0, notPhoto = 0;
  for (const { handle: source, posts } of results) {
    for (const p of posts) {
      total++;
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      if (p.mediaType === "video") { videos++; continue; }
      if (EXCLUDE_CREATORS[p.author?.handle] || EXCLUDE_IDS[p.id]) { notPhoto++; continue; }
      const text = p.text ?? "";
      if (NOT_PHOTOGRAPHY.test(text)) { notPhoto++; continue; }
      const loc = stateOf(text);
      if (!loc) { offTopic++; continue; }
      rows.push({
        id: p.id,
        url: p.url,
        creator: p.author?.handle ?? source,
        creatorName: p.author?.displayName ?? null,
        foundVia: source,
        state: loc.state,
        place: loc.place === loc.state ? loc.state : titleCase(loc.place),
        mediaType: p.mediaType,
        likes: p.likes ?? null,
        postedAt: p.postedAt,
        withinSixMonths: NOW - Date.parse(p.postedAt) <= SIX_MONTHS,
        caption: text.replace(/\s+/g, " ").slice(0, 160),
      });
    }
  }
  rows.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
  fs.writeFileSync(OUT, JSON.stringify({
    provider: "monid", endpoint: "sft /free/instagram/posts", fetchedAt: new Date().toISOString(),
    accountsRead: results.map((r) => ({ handle: r.handle, status: r.status, posts: r.posts.length })),
    counts: { postsSeen: total, unique: seen.size, videosExcluded: videos, notPhotographyExcluded: notPhoto, noVerifiedNortheastLocation: offTopic, eligible: rows.length },
    posts: rows,
  }, null, 2) + "\n");
  console.log(`\n${rows.length} eligible of ${seen.size} unique posts (videos ${videos}, non-photography ${notPhoto}, no verified NE location ${offTopic}). Wrote ${path.relative(process.cwd(), OUT)}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
