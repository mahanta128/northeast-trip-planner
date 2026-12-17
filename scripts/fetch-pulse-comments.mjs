#!/usr/bin/env node
/**
 * Refreshes The Northeast Pulse snapshot from YouTube, through Monid's free
 * Simple Free Tools endpoints (provider "sft"): /free/youtube/search and
 * /free/youtube/comments. Every run is capped at $0 (maxCost: 0), so a paid
 * call is refused before anything is charged.
 *
 * Usage: node scripts/fetch-pulse-comments.mjs           fetch fresh (about 24 free calls)
 *        node scripts/fetch-pulse-comments.mjs --reuse   re-filter the last runs saved by Monid (no new calls)
 * Reads MONID_API_KEY from .env.local (never printed). Writes
 * src/app/components/pulse/pulseFeed.json for review before it ships.
 * About 24 calls per refresh; the free tier allows 50/hour, 200/day shared.
 */
import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const KEY = process.env.MONID_API_KEY;
if (!KEY) {
  console.error("MONID_API_KEY is not set in .env.local");
  process.exit(1);
}

const API = "https://api.monid.ai/v1";
const OUT = path.join(process.cwd(), "src/app/components/pulse/pulseFeed.json");
const PER_STATE = 2;
const VIDEOS_PER_STATE = 2;

/** Search phrase and the places that count as on-topic, per state. */
const STATES = [
  { state: "Arunachal Pradesh", query: "Arunachal Pradesh travel vlog", places: ["arunachal", "tawang", "ziro", "sela", "dirang", "bomdila", "mechuka", "itanagar", "bhalukpong"] },
  { state: "Assam", query: "Assam travel vlog Kaziranga Majuli", places: ["assam", "guwahati", "kaziranga", "majuli", "kamakhya", "jorhat", "tezpur", "brahmaputra"] },
  { state: "Manipur", query: "Manipur travel vlog Loktak", places: ["manipur", "imphal", "loktak", "moirang", "ukhrul", "keibul"] },
  { state: "Meghalaya", query: "Meghalaya travel vlog", places: ["meghalaya", "shillong", "cherrapunji", "sohra", "dawki", "mawlynnong", "umngot", "living root", "root bridge"] },
  { state: "Mizoram", query: "Mizoram travel vlog Aizawl", places: ["mizoram", "aizawl", "reiek", "champhai", "mizo"] },
  { state: "Nagaland", query: "Nagaland travel vlog Kohima", places: ["nagaland", "kohima", "dzukou", "dzükou", "hornbill", "khonoma", "mokokchung", "naga"] },
  { state: "Sikkim", query: "Sikkim travel vlog Gangtok", places: ["sikkim", "gangtok", "lachung", "yumthang", "nathula", "nathu la", "tsomgo", "pelling", "zuluk", "gurudongmar"] },
  { state: "Tripura", query: "Tripura travel vlog Agartala", places: ["tripura", "agartala", "neermahal", "unakoti", "udaipur", "jampui"] },
];

const TRAVEL_WORDS = [
  "trip", "travel", "visit", "visited", "went", "go ", "going", "stay", "homestay", "hotel", "taxi", "cab", "bike", "drive",
  "road", "trek", "permit", "weather", "rain", "monsoon", "winter", "cold", "snow", "season", "month", "days", "budget",
  "food", "people", "local", "village", "waterfall", "river", "lake", "mountain", "hill", "view", "beautiful", "peaceful",
  "clean", "safe", "plan", "itinerary", "april", "may", "june", "october", "november", "december", "march", "february",
];
/** Comments about the video or creator rather than the place. */
const ABOUT_THE_VIDEO = /\b(video|videos|vlog|vlogs|blog|subscribe|subscribed|subscriber|channel|content|creator|youtuber|editing|edited|views|shot|presented|camera|drone|keep it up|keep up|you deserve|bro|brother|bhai|sir|ma'am|maam|madam|didi|music|song|hit like|like if|who else|anyone|she is|he is|human being|lol|lmao|fan|vlogger|vloggers|traveller|you're traveling|you are traveling)\b/i;
/** Topics that do not belong on a travel homepage. */
const SENSITIVE = /\b(hindu|hindus|vaishnav|vaishnavite|muslim|muslims|christian|christians|islam|religion|religious|caste|politics|political|government|modi|bjp|congress|fighting|fight|war|riot|violence|army|china|chinese|bangladeshi|illegal|immigrant|pm|prime minister|cm|chief minister|minister|head hunting|headhunting|head-hunting|tribal war|burning|conflict|crisis|curfew|internet ban|kuki|meitei|clash|clashes|killed|dead|death)\b/i;
/** Comments vetoed by hand after review (comment ids). */
const EXCLUDE_IDS = new Set([]);
const LINKISH = /(https?:\/\/|www\.|\.com\b|\.in\b|@\w|#\w)/i;
const BLOCKLIST = /\b(fuck|shit|bitch|bastard|idiot|stupid|chutiya|madarchod|bc\b|mc\b|porn|sex|hate|chinki)\b/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run(endpoint, body) {
  const res = await fetch(`${API}/run`, {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ provider: "sft", endpoint, input: { body }, maxCost: 0, tag: "northeast-pulse" }),
  });
  let data = await res.json().catch(() => null);
  if (!res.ok && res.status !== 202) {
    throw new Error(`${endpoint}: HTTP ${res.status} ${data?.message ?? ""}`.trim());
  }
  const started = Date.now();
  while (data && (data.status === "RUNNING" || data.status === "READY")) {
    if (Date.now() - started > 120_000) throw new Error(`${endpoint}: timed out`);
    await sleep(3000);
    const poll = await fetch(`${API}/runs/${data.runId}`, { headers: { Authorization: `Bearer ${KEY}` } });
    data = await poll.json().catch(() => null);
  }
  if (!data || data.status !== "COMPLETED") throw new Error(`${endpoint}: run ${data?.status ?? "unknown"}`);
  const cost = data.billing?.reportedCost?.value ?? data.cost?.value ?? 0;
  if (cost !== 0) throw new Error(`${endpoint}: unexpected cost ${cost}`);
  if (data.providerResponse?.httpStatus && data.providerResponse.httpStatus >= 300) return null;
  return data.output;
}

function clean(text) {
  return String(text ?? "")
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/:[a-z0-9-]+(?:-[a-z0-9]+)*:/gi, " ") // YouTube emoji shortcodes, e.g. :face-green-smiling:
    .replace(/[\u0000-\u001F\u007F​-‏‪-‮]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function latinShare(text) {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (!letters.length) return 0;
  return letters.filter((c) => /[A-Za-z]/.test(c)).length / letters.length;
}

function score(text, likes, author, places) {
  const lower = text.toLowerCase();
  let s = Math.min(likes, 200) / 10;
  s += places.filter((p) => lower.includes(p)).length * 6;
  s += TRAVEL_WORDS.filter((w) => lower.includes(w)).length * 2;
  if (text.includes("?")) s += 3;
  if (/^user-[a-z0-9]+$/i.test(author)) s -= 4;
  if (text.length < 60) s -= 3;
  return s;
}

/** Runs tasks with a small concurrency limit, keeping order. */
async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
      }
    }),
  );
  return out;
}

const REUSE = process.argv.includes("--reuse");
let calls = 0;
const picked = [];
const usedAuthors = new Set();
/** jobs: one per video, with that video's state and its comments. */
let jobs = [];

if (REUSE) {
  // Rebuild from runs Monid already holds for this tag: reads stored output, no provider calls.
  const list = await fetch(`${API}/runs?tag=northeast-pulse&limit=100`, { headers: { Authorization: `Bearer ${KEY}` } }).then((r) => r.json());
  const runs = (list.items ?? []).filter((r) => r.status === "COMPLETED");
  const full = await pool(runs, 4, (r) => fetch(`${API}/runs/${r.runId}`, { headers: { Authorization: `Bearer ${KEY}` } }).then((x) => x.json()));
  const videoState = new Map();
  for (const r of full) {
    if (r.endpoint !== "/free/youtube/search") continue;
    const s = STATES.find((st) => st.query === r.input?.body?.query);
    if (s) for (const v of r.output?.videos ?? []) videoState.set(v.id, { s, v });
  }
  for (const r of full) {
    if (r.endpoint !== "/free/youtube/comments") continue;
    const hit = videoState.get(r.input?.body?.video);
    if (hit) jobs.push({ ...hit, comments: r.output?.comments ?? [] });
  }
  console.log(`Reusing ${full.length} saved runs (${jobs.length} videos); no new Monid calls.`);
} else {
  const searches = await pool(STATES, 3, async (s) => {
    calls++;
    try {
      const out = await run("/free/youtube/search", { query: s.query, limit: 8 });
      return out?.videos ?? [];
    } catch (e) {
      console.warn(`search failed for ${s.state}: ${e.message}`);
      return [];
    }
  });
  STATES.forEach((s, i) => {
    const videos = searches[i]
      .filter((v) => (v.durationSeconds ?? 0) > 120 && (v.comments ?? 0) >= 15)
      .sort((a, b) => (b.comments ?? 0) - (a.comments ?? 0))
      .slice(0, VIDEOS_PER_STATE);
    for (const v of videos) jobs.push({ s, v, comments: [] });
  });
  await pool(jobs, 3, async (job) => {
    calls++;
    try {
      const out = await run("/free/youtube/comments", { video: job.v.id, limit: 20 });
      job.comments = out?.comments ?? [];
    } catch (e) {
      console.warn(`comments failed for ${job.v.id}: ${e.message}`);
    }
  });
}

for (const s of STATES) {
  const candidates = [];
  for (const { s: js, v, comments } of jobs) {
    if (js !== s) continue;
    const creator = (v.author?.handle ?? "").toLowerCase();
    for (const c of comments) {
      if (!c?.id || c.id.includes(".")) continue; // replies
      const author = String(c.author ?? "").replace(/^@/, "");
      if (!author || author.toLowerCase() === creator) continue; // creator's own (often pinned promos)
      if (EXCLUDE_IDS.has(c.id)) continue;
      const text = clean(c.text);
      if (text.length < 55 || text.length > 230) continue;
      if (LINKISH.test(text) || ABOUT_THE_VIDEO.test(text) || BLOCKLIST.test(text) || SENSITIVE.test(text)) continue;
      if (latinShare(text) < 0.85) continue;
      if (/(.)\1{4,}/.test(text) || (text.match(/[A-Z]/g) ?? []).length > text.length * 0.5) continue;
      candidates.push({
        id: c.id,
        text,
        author,
        state: s.state,
        videoId: v.id,
        videoTitle: clean(v.title),
        url: `https://www.youtube.com/watch?v=${v.id}&lc=${c.id}`,
        publishedAt: c.postedAt ?? null,
        likeCount: typeof c.likes === "number" ? c.likes : null,
        _score: score(text, c.likes ?? 0, author, s.places),
      });
    }
  }
  candidates.sort((a, b) => b._score - a._score);
  let n = 0;
  for (const c of candidates) {
    if (n >= PER_STATE) break;
    if (usedAuthors.has(c.author.toLowerCase())) continue;
    if (c._score < 4) break;
    usedAuthors.add(c.author.toLowerCase());
    picked.push(c);
    n++;
  }
  console.log(`${s.state}: ${candidates.length} usable, picked ${n}`);
}

// Order so that index i covers state i % 8 where possible (keeps neighbours varied).
const byState = STATES.map((s) => picked.filter((c) => c.state === s.state));
const ordered = [];
for (let round = 0; round < PER_STATE; round++) for (const list of byState) if (list[round]) ordered.push(list[round]);

const feed = {
  provider: "monid",
  source: "YouTube top comments via Monid (sft /free/youtube/search + /free/youtube/comments)",
  fetchedAt: new Date().toISOString(),
  comments: ordered.map((c) => Object.fromEntries(Object.entries(c).filter(([k]) => k !== "_score"))),
};
fs.writeFileSync(OUT, `${JSON.stringify(feed, null, 2)}\n`);
console.log(`\n${calls} new Monid calls, all at $0. Wrote ${feed.comments.length} comments to ${path.relative(process.cwd(), OUT)}`);
