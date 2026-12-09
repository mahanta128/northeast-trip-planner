"use client";

import { useState, useEffect } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { format, addDays, parseISO } from "date-fns";
import { useRouter } from "next/navigation";
import { TRIP_DEFAULTS, type BudgetKey, type TripRequest } from "@/lib/trip/request";
import dynamic from "next/dynamic";
import Image from "next/image";
import RhyeChat, { RhinoIcon } from "./RhyeChat";
import { PremiumIcon, InlineIcon } from "./ui/Icon";
import {
  computeBudget, getSeasonData, PERMIT_INFO, getFestivals,
  type BudgetTier, type ComputedBudget, type SeasonData, type PermitData, type FestivalData,
} from "../lib/tripData";
import { meghalayaKnowledge } from "../lib/meghalaya";

const JourneyMap = dynamic(() => import("./JourneyMap"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-[#F4F7FD] animate-pulse rounded-b-3xl">
      <span className="text-[12px] text-[#A8B5C8] font-medium">Loading map…</span>
    </div>
  ),
});

/* ─── Constants ───────────────────────────────────────────── */

const STEPS   = ["Finding best travel route", "Matching budget", "Building itinerary"];

const BUDGET_LEVELS = [
  {
    key:         "Budget",
    label:       "Budget Explorer",
    budgetTier:  "budget",
    budgetRange: "₹8k–15k",
    budgetStyle: "Shared transport, budget stays, local food.",
  },
  {
    key:         "Comfortable",
    label:       "Comfortable Trip",
    budgetTier:  "comfortable",
    budgetRange: "₹20k–35k",
    budgetStyle: "Good hotels, cafés, mixed transport.",
  },
  {
    key:         "Premium",
    label:       "Premium Escape",
    budgetTier:  "premium",
    budgetRange: "₹40k+",
    budgetStyle: "Boutique stays, private transport, slower travel.",
  },
];

/* ─── Types ───────────────────────────────────────────────── */

interface TransportLeg {
  mode: string; leg: string; duration: string; cost: string;
}

interface TripPlan {
  tripTitle: string;
  summary: string;
  tripFit: { score: string; summary: string; reasons: string[] };
  transport: TransportLeg[];
  stay: { base: string; priceRange: string; bestFor: string[] };
  budget: { transport: string; stay: string; food: string; localTravel: string };
  itinerary: { day: number; location: string; highlights: string[]; localTip?: string; hiddenGem?: string; avoidThis?: string }[];
  realityCheck: string[];
  inspirationNote?: string;
}

interface TripContext {
  days: number;
  travelers: number;
  origin: string;
  destination: string;
  startDateFormatted: string;
  endDateFormatted: string;
  month: number;
  budget: ComputedBudget;
  season: SeasonData | null;
  permit: PermitData;
  festivals: FestivalData[];
  travelStyle: string;
  /** Specific places to build the route around, e.g. the searched-for town. */
  inspirationLocations?: { id: string; name: string; state?: string }[];
  /** Shown instead of exact dates when the traveller hasn't chosen any. */
  datesLabel?: string;
  flexibleDates?: boolean;
  startISO?: string;
  endISO?: string;
}

/* ─── Pill ────────────────────────────────────────────────── */

function Pill({
  selected, onClick, disabled, children, accentColor,
}: {
  selected: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode;
  accentColor?: string;
}) {
  const selectedOverride = selected && !disabled && accentColor
    ? { background: accentColor, borderColor: accentColor }
    : {};
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      style={selectedOverride}
      className={`relative px-4 py-2 rounded-full text-sm font-medium border transition-all duration-200 ${
        disabled
          ? "border-[#DDE8F7] bg-[#F9FBFF] text-[#A8B5C8] cursor-not-allowed"
          : selected
          ? "border-[#2551CC] bg-[#2551CC] text-white shadow-sm"
          : "border-[#DDE8F7] bg-transparent text-[#6B7280] hover:border-[#2551CC]/50 hover:text-[#2551CC] cursor-pointer"
      }`}
    >
      {children}
    </button>
  );
}

/* ─── Loading ─────────────────────────────────────────────── */

function LoadingState({ origin, place }: { origin: string; place: string }) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
    }, 1400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 pt-20 pb-28 text-center" role="status" aria-live="polite">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-2 border-sage" />
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand" />
        <span className="absolute inset-0 flex items-center justify-center">
          <RhinoIcon size={28} color="#245438" />
        </span>
      </div>
      <h1 className="mt-8 text-[1.6rem] font-bold tracking-[-0.02em] text-ink">Creating your trip</h1>
      <p className="mt-2 text-[15px] text-ink-muted">
        {origin} <span aria-hidden="true">→</span> {place}
      </p>
      <ol className="mt-9 w-full space-y-2.5 text-left">
        {STEPS.map((label, i) => {
          const done = i < activeStep;
          const active = i === activeStep;
          return (
            <li
              key={label}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-[14.5px] transition-colors ${
                active ? "border-brand/30 bg-sage/60 text-ink" : done ? "border-line bg-surface text-ink" : "border-line bg-surface text-ink-muted/70"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                  done ? "bg-brand text-white" : active ? "border-2 border-brand" : "border border-line"
                }`}
                aria-hidden="true"
              >
                {done ? "✓" : ""}
              </span>
              {label}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

type InsightStyle = {
  icon: string; label: string;
  bg: string; border: string;
  iconBg: string; iconColor: string;
  labelColor: string; textColor: string;
  text: string;
};

function classify(item: string): InsightStyle {
  const isWarn = item.startsWith("⚠");
  const text   = item.replace(/^[✓⚠]\s*/, "").trim();
  const t      = text.toLowerCase();

  if (isWarn) {
    if (/rain|monsoon|weather|flood|storm|cloud|fog|mist|temperature|climate/.test(t))
      return {
        icon: "weather", label: "Weather Advisory",
        bg: "bg-[#EFF8FF]", border: "border-[#BAE0FD]",
        iconBg: "bg-[#DBEAFE]", iconColor: "text-[#1D4ED8]",
        labelColor: "text-[#1D4ED8]", textColor: "text-[#1E3A5F]", text,
      };
    if (/road|landslide|traffic|route|drive|highway|motorable|jeep|vehicle|km|hour/.test(t))
      return {
        icon: "road", label: "Road Advisory",
        bg: "bg-[#FFF7ED]", border: "border-[#FDBA74]",
        iconBg: "bg-[#FFEDD5]", iconColor: "text-[#C2410C]",
        labelColor: "text-[#C2410C]", textColor: "text-[#7C2D12]", text,
      };
    return {
      icon: "warning", label: "Warning",
      bg: "bg-[#FFFBEB]", border: "border-[#FDE68A]",
      iconBg: "bg-[#FEF3C7]", iconColor: "text-[#B45309]",
      labelColor: "text-[#B45309]", textColor: "text-[#78350F]", text,
    };
  }

  if (/^(book|bring|carry|check|consider|avoid|plan|note|remember|ensure|verify|download|ask|arrange|use|opt|hire|get|buy|pay)/i.test(text))
    return {
      icon: "tip", label: "Travel Tip",
      bg: "bg-[#F9FBFF]", border: "border-[#DDE8F7]",
      iconBg: "bg-[#EEF3FB]", iconColor: "text-[#2551CC]",
      labelColor: "text-[#2551CC]", textColor: "text-[#1C2333]", text,
    };

  return {
    icon: "check", label: "Confirmed",
    bg: "bg-[#F0FDF4]", border: "border-[#BBF7D0]",
    iconBg: "bg-[#DCFCE7]", iconColor: "text-[#16A34A]",
    labelColor: "text-[#16A34A]", textColor: "text-[#14532D]", text,
  };
}

function getRealityCategory(text: string, isWarn: boolean): string {
  const t = text.toLowerCase();
  if (isWarn) {
    if (/rain|monsoon|weather|flood|storm|cloud|fog|temperature|climate/.test(t)) return "Weather Note";
    if (/road|landslide|route|drive|highway|pass|closure|vehicle/.test(t))        return "Road Condition";
    return "Heads Up";
  }
  if (/book|reserve|ticket|accommodation|hotel|seat|spot/.test(t)) return "Book Ahead";
  if (/permit|document|id|inner line|entry|ilp|pass/.test(t))      return "Permit Intel";
  if (/carry|bring|pack|wear|gear|torch|rain/.test(t))             return "Pack This";
  if (/food|eat|local|restaurant|cafe|chai|market|tea/.test(t))    return "Local Intel";
  return "Insider Note";
}

function parseMidpoint(val: string): number {
  const nums = val.replace(/[₹,\s]/g, "").match(/[\d.]+[kLl]?/g) ?? [];
  const toNum = (s: string): number => {
    const n = parseFloat(s);
    if (/[Ll]/.test(s)) return n * 100_000;
    if (/k/.test(s))    return n * 1_000;
    return n;
  };
  if (!nums.length)  return 0;
  if (nums.length === 1) return toNum(nums[0]);
  return (toNum(nums[0]!) + toNum(nums[nums.length - 1]!)) / 2;
}

function getTransportContext(leg: { mode: string; leg: string }): string | null {
  const route = leg.leg.toLowerCase();
  const mode  = leg.mode.toLowerCase();
  if (/flight|air|plane/.test(mode) || /airport|airline/.test(route))
    return "Book 3–4 weeks ahead for best fares";
  if (/train|rail/.test(mode) || /railway|station/.test(route))
    return "Reserve berths early — trains fill quickly";
  if (/ferry|boat|ship/.test(mode) || /river|brahmaputra|ferry|cruise/.test(route))
    return "Check seasonal ferry schedules in advance";
  if (/mountain|hill|cherrapunji|dawki|mawlynnong|tawang|ziro|mechuka|dzukou|arunachal|sikkim|manipur/.test(route))
    return "Mountain roads — plan arrival before sunset";
  if (/kaziranga|manas|park|reserve|sanctuary/.test(route))
    return "Entry permits required — arrange ahead";
  if (/scenic|valley|tea garden|plantation/.test(route))
    return "Scenic stretch — allow time for stops";
  return null;
}

function isTaxiMode(mode: string): boolean {
  // also catches emoji-prefixed AI strings like "🚕 Shared Cab"
  return /🚕|🚗|🚙|🚘|🚖/.test(mode) ||
    /taxi|cab|jeep|suv|innova|bolero|sedan|car|shared.*cab|private.*cab/i.test(mode);
}

function isFlightMode(leg: { mode: string; leg: string }): boolean {
  const mode  = leg.mode;
  const route = leg.leg.toLowerCase();
  return /✈|flight|air|plane/i.test(mode) || /airport|airline/.test(route);
}

function getTransportIconName(leg: { mode: string; leg: string }): string {
  const mode  = leg.mode.toLowerCase();
  const route = leg.leg.toLowerCase();
  if (/train|rail/.test(mode) || /railway|station/.test(route)) return "train";
  if (/ferry|boat|ship/.test(mode) || /river|ferry|cruise/.test(route)) return "ship";
  if (/bus/.test(mode)) return "bus";
  return "transport";
}

/* ─── Itinerary helpers ───────────────────────────────────── */

const THEME_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  Adventure:    { bg: "bg-[#FFF7ED]", text: "text-[#C2410C]", border: "border-[#FDBA74]" },
  Cultural:     { bg: "bg-[#F5F3FF]", text: "text-[#7C3AED]", border: "border-[#DDD6FE]" },
  Nature:       { bg: "bg-[#F0FDF4]", text: "text-[#16A34A]", border: "border-[#BBF7D0]" },
  Spiritual:    { bg: "bg-[#FFFBEB]", text: "text-[#92400E]", border: "border-[#FDE68A]" },
  Scenic:       { bg: "bg-[#EFF8FF]", text: "text-[#1D4ED8]", border: "border-[#BAE0FD]" },
  "Travel Day": { bg: "bg-[#F9FBFF]", text: "text-[#6B7280]", border: "border-[#DDE8F7]" },
  Explore:      { bg: "bg-[#EEF3FB]", text: "text-[#2551CC]", border: "border-[#DDE8F7]" },
};

function getDayTheme(location: string, highlights: string[]): string {
  const t = [location, ...highlights].join(" ").toLowerCase();
  if (/trek|hike|climb|waterfall|cave|raft|zipline/.test(t))   return "Adventure";
  if (/market|local food|tribe|festival|heritage|museum/.test(t)) return "Cultural";
  if (/garden|forest|wildlife|bird|sanctuary|national park/.test(t)) return "Nature";
  if (/temple|monastery|church|sacred|prayer|spiritual/.test(t)) return "Spiritual";
  if (/lake|beach|river|scenic|valley|viewpoint/.test(t))       return "Scenic";
  if (/transfer|check.?in|drive|arrive|depart/.test(t))         return "Travel Day";
  return "Explore";
}

function distributeHighlights(hs: string[]): [string[], string[], string[]] {
  const n = hs.length;
  if (n <= 1) return [hs, [], []];
  if (n === 2) return [[hs[0]], [hs[1]], []];
  if (n === 3) return [[hs[0]], [hs[1]], [hs[2]]];
  const a = Math.ceil(n / 3);
  const b = Math.ceil((n - a) / 2);
  return [hs.slice(0, a), hs.slice(a, a + b), hs.slice(a + b)];
}

function getDayNote(location: string, highlights: string[], realityCheck: string[]): string | null {
  const locWord = location.split(/[,\s]/)[0].toLowerCase();
  const match   = realityCheck.find(r =>
    r.startsWith("⚠") && r.toLowerCase().includes(locWord)
  );
  if (match) return match.replace(/^⚠\s*/, "").trim();
  const t = [location, ...highlights].join(" ").toLowerCase();
  if (/monsoon|rain|flood/.test(t))       return "Rain likely — carry waterproofs";
  if (/mountain|hill|road|pass/.test(t))  return "Mountain roads — plan arrivals before sunset";
  return null;
}

function matchesInspiration(dayLocation: string, item: { name: string }): boolean {
  const a = dayLocation.toLowerCase();
  const b = item.name.toLowerCase();
  return a.includes(b) || b.includes(a);
}

/* ─── Destination Hero ─────────────────────────────────────── */

interface DestHeroTheme {
  tagline: string;
  gradient: string;
  orb1: string;
  orb2: string;
  mistColor: string;
  textAccent: string;
  badgeBg: string;
  badgeBorder: string;
  highlights: string[];
  terrain: "hills" | "peaks";
  terrainFar: string;
  terrainMid: string;
  terrainNear: string;
  overlayBottom: string;
}

const DEST_HERO_THEMES: Record<string, DestHeroTheme> = {
  Meghalaya: {
    tagline: "Abode of Clouds",
    gradient: "linear-gradient(162deg, #061812 0%, #0D2518 42%, #0A1E26 72%, #051016 100%)",
    orb1: "radial-gradient(circle, rgba(28,90,48,0.58) 0%, transparent 68%)",
    orb2: "radial-gradient(circle, rgba(12,70,90,0.32) 0%, transparent 68%)",
    mistColor: "radial-gradient(ellipse, rgba(48,128,72,0.24) 0%, transparent 68%)",
    textAccent: "#86EFAC",
    badgeBg: "rgba(34,197,94,0.12)",
    badgeBorder: "rgba(34,197,94,0.26)",
    highlights: ["Cherrapunji", "Root Bridges", "Dawki River", "Mawlynnong"],
    terrain: "hills",
    terrainFar:  "rgba(18,56,28,0.52)",
    terrainMid:  "rgba(10,38,18,0.72)",
    terrainNear: "rgba(5,20,10,0.90)",
    overlayBottom: "rgba(3,10,5,0.97)",
  },
  "Arunachal Pradesh": {
    tagline: "Land of the Rising Sun",
    gradient: "linear-gradient(162deg, #060A18 0%, #091228 42%, #180A08 72%, #050818 100%)",
    orb1: "radial-gradient(circle, rgba(28,58,155,0.52) 0%, transparent 68%)",
    orb2: "radial-gradient(circle, rgba(130,55,20,0.28) 0%, transparent 68%)",
    mistColor: "radial-gradient(ellipse, rgba(50,80,200,0.18) 0%, transparent 68%)",
    textAccent: "#93C5FD",
    badgeBg: "rgba(59,130,246,0.12)",
    badgeBorder: "rgba(59,130,246,0.26)",
    highlights: ["Tawang Monastery", "Sela Pass", "Ziro Valley", "Namdapha"],
    terrain: "peaks",
    terrainFar:  "rgba(14,24,52,0.52)",
    terrainMid:  "rgba(9,16,36,0.72)",
    terrainNear: "rgba(4,8,20,0.90)",
    overlayBottom: "rgba(3,5,12,0.97)",
  },
  Sikkim: {
    tagline: "Where Mountains Meet Sky",
    gradient: "linear-gradient(162deg, #050D1A 0%, #071622 42%, #081A2C 72%, #040B18 100%)",
    orb1: "radial-gradient(circle, rgba(38,98,200,0.46) 0%, transparent 68%)",
    orb2: "radial-gradient(circle, rgba(140,200,255,0.10) 0%, transparent 68%)",
    mistColor: "radial-gradient(ellipse, rgba(80,148,240,0.18) 0%, transparent 68%)",
    textAccent: "#7DD3FC",
    badgeBg: "rgba(14,165,233,0.12)",
    badgeBorder: "rgba(14,165,233,0.26)",
    highlights: ["Gangtok", "Pelling", "Tsomgo Lake", "Nathu La"],
    terrain: "peaks",
    terrainFar:  "rgba(14,28,52,0.50)",
    terrainMid:  "rgba(8,18,36,0.70)",
    terrainNear: "rgba(4,10,22,0.90)",
    overlayBottom: "rgba(3,6,14,0.97)",
  },
  Assam: {
    tagline: "Garden of the East",
    gradient: "linear-gradient(162deg, #071410 0%, #0E2018 42%, #1A2808 72%, #070E05 100%)",
    orb1: "radial-gradient(circle, rgba(130,170,30,0.50) 0%, transparent 68%)",
    orb2: "radial-gradient(circle, rgba(200,140,20,0.28) 0%, transparent 68%)",
    mistColor: "radial-gradient(ellipse, rgba(160,200,40,0.20) 0%, transparent 68%)",
    textAccent: "#BEF264",
    badgeBg: "rgba(132,204,22,0.12)",
    badgeBorder: "rgba(132,204,22,0.26)",
    highlights: ["Kaziranga", "Majuli Island", "Kamakhya Temple", "Tea Gardens"],
    terrain: "hills",
    terrainFar:  "rgba(28,52,10,0.52)",
    terrainMid:  "rgba(18,36,6,0.72)",
    terrainNear: "rgba(8,18,3,0.90)",
    overlayBottom: "rgba(4,9,2,0.97)",
  },
  Manipur: {
    tagline: "Jewel of the East",
    gradient: "linear-gradient(162deg, #0A0818 0%, #140C28 42%, #0C1620 72%, #060810 100%)",
    orb1: "radial-gradient(circle, rgba(120,60,190,0.48) 0%, transparent 68%)",
    orb2: "radial-gradient(circle, rgba(40,120,160,0.28) 0%, transparent 68%)",
    mistColor: "radial-gradient(ellipse, rgba(140,80,220,0.18) 0%, transparent 68%)",
    textAccent: "#C4B5FD",
    badgeBg: "rgba(139,92,246,0.12)",
    badgeBorder: "rgba(139,92,246,0.26)",
    highlights: ["Loktak Lake", "Ima Keithel", "Shirui Lily", "Keibul Lamjao"],
    terrain: "hills",
    terrainFar:  "rgba(24,12,48,0.52)",
    terrainMid:  "rgba(16,8,32,0.72)",
    terrainNear: "rgba(8,4,18,0.90)",
    overlayBottom: "rgba(4,2,10,0.97)",
  },
  Mizoram: {
    tagline: "Land of Blue Mountains",
    gradient: "linear-gradient(162deg, #040C1C 0%, #081428 42%, #0A1830 72%, #040A1A 100%)",
    orb1: "radial-gradient(circle, rgba(30,80,180,0.50) 0%, transparent 68%)",
    orb2: "radial-gradient(circle, rgba(60,140,220,0.22) 0%, transparent 68%)",
    mistColor: "radial-gradient(ellipse, rgba(50,110,200,0.20) 0%, transparent 68%)",
    textAccent: "#BAE6FD",
    badgeBg: "rgba(56,189,248,0.12)",
    badgeBorder: "rgba(56,189,248,0.26)",
    highlights: ["Phawngpui Peak", "Vantawng Falls", "Aizawl", "Champhai"],
    terrain: "peaks",
    terrainFar:  "rgba(10,22,52,0.52)",
    terrainMid:  "rgba(6,14,36,0.72)",
    terrainNear: "rgba(3,7,20,0.90)",
    overlayBottom: "rgba(2,4,12,0.97)",
  },
  Nagaland: {
    tagline: "Land of Festivals",
    gradient: "linear-gradient(162deg, #180806 0%, #280E08 42%, #1C1006 72%, #100604 100%)",
    orb1: "radial-gradient(circle, rgba(200,60,20,0.48) 0%, transparent 68%)",
    orb2: "radial-gradient(circle, rgba(200,130,20,0.24) 0%, transparent 68%)",
    mistColor: "radial-gradient(ellipse, rgba(220,80,30,0.18) 0%, transparent 68%)",
    textAccent: "#FCA5A5",
    badgeBg: "rgba(239,68,68,0.12)",
    badgeBorder: "rgba(239,68,68,0.26)",
    highlights: ["Hornbill Festival", "Kohima", "Dzukou Valley", "Naga Heritage Village"],
    terrain: "peaks",
    terrainFar:  "rgba(36,10,6,0.52)",
    terrainMid:  "rgba(24,6,4,0.72)",
    terrainNear: "rgba(12,3,2,0.90)",
    overlayBottom: "rgba(6,2,1,0.97)",
  },
};

/* ─── Destination Mood System ─────────────────────────────── */

interface MoodTheme {
  moodLabel:   string;
  moodTagline: string;
  pageBg:      string;
  pageGlow:    string;
  cardBorder:  string;
  cardTint:    string;
  accentColor: string;
  accentLight: string;
  formGlow:    string;
}

const MOOD_THEMES: Record<string, MoodTheme> = {
  Meghalaya: {
    moodLabel:   "Monsoon Serenity",
    moodTagline: "Misty · Calm · Adventurous",
    pageBg:      "#E8EEF8",
    pageGlow:    "radial-gradient(ellipse 100% 45% at 50% 0%, rgba(37,81,204,0.07) 0%, transparent 100%)",
    cardBorder:  "#D2E0F2",
    cardTint:    "#F4F8FD",
    accentColor: "#2551CC",
    accentLight: "#EEF3FB",
    formGlow:    "0 32px 120px rgba(14,22,46,0.20), 0 8px 32px rgba(14,22,46,0.08)",
  },
  "Arunachal Pradesh": {
    moodLabel:   "Mountain Expedition",
    moodTagline: "Adventure · Rugged · Sunrise Energy",
    pageBg:      "#EDE9E1",
    pageGlow:    "radial-gradient(ellipse 100% 45% at 50% 0%, rgba(184,94,26,0.09) 0%, transparent 100%)",
    cardBorder:  "#DDD5C8",
    cardTint:    "#FAF7F3",
    accentColor: "#B85E1A",
    accentLight: "#FBF1E7",
    formGlow:    "0 32px 120px rgba(184,94,26,0.16), 0 8px 32px rgba(184,94,26,0.08)",
  },
  Sikkim: {
    moodLabel:   "Alpine Calm",
    moodTagline: "Minimal · Peaceful · Elevated",
    pageBg:      "#EBF1F8",
    pageGlow:    "radial-gradient(ellipse 100% 45% at 50% 0%, rgba(26,75,175,0.07) 0%, transparent 100%)",
    cardBorder:  "#D0DCF0",
    cardTint:    "#F5F8FD",
    accentColor: "#1A4BAF",
    accentLight: "#EBF1FB",
    formGlow:    "0 32px 120px rgba(26,75,175,0.16), 0 8px 32px rgba(26,75,175,0.08)",
  },
  Assam: {
    moodLabel:   "Wild & Golden",
    moodTagline: "Lush · Wild · Timeless",
    pageBg:      "#EDF4E8",
    pageGlow:    "radial-gradient(ellipse 100% 45% at 50% 0%, rgba(101,163,13,0.08) 0%, transparent 100%)",
    cardBorder:  "#D0E8C0",
    cardTint:    "#F5FAF0",
    accentColor: "#4D7C0F",
    accentLight: "#ECFCCB",
    formGlow:    "0 32px 120px rgba(77,124,15,0.16), 0 8px 32px rgba(77,124,15,0.08)",
  },
  Manipur: {
    moodLabel:   "Lake & Legend",
    moodTagline: "Serene · Cultural · Vibrant",
    pageBg:      "#EEE8F8",
    pageGlow:    "radial-gradient(ellipse 100% 45% at 50% 0%, rgba(109,40,217,0.07) 0%, transparent 100%)",
    cardBorder:  "#D8C8F0",
    cardTint:    "#F8F5FD",
    accentColor: "#6D28D9",
    accentLight: "#EDE9FE",
    formGlow:    "0 32px 120px rgba(109,40,217,0.14), 0 8px 32px rgba(109,40,217,0.07)",
  },
  Mizoram: {
    moodLabel:   "Blue Mountain Calm",
    moodTagline: "Peaceful · Clean · Scenic",
    pageBg:      "#E8EFF8",
    pageGlow:    "radial-gradient(ellipse 100% 45% at 50% 0%, rgba(14,116,144,0.07) 0%, transparent 100%)",
    cardBorder:  "#C8DDEF",
    cardTint:    "#F2F8FD",
    accentColor: "#0E7490",
    accentLight: "#E0F2FE",
    formGlow:    "0 32px 120px rgba(14,116,144,0.15), 0 8px 32px rgba(14,116,144,0.07)",
  },
  Nagaland: {
    moodLabel:   "Warrior Spirit",
    moodTagline: "Bold · Festive · Authentic",
    pageBg:      "#F5EAE8",
    pageGlow:    "radial-gradient(ellipse 100% 45% at 50% 0%, rgba(185,28,28,0.07) 0%, transparent 100%)",
    cardBorder:  "#EDD0CC",
    cardTint:    "#FDF5F4",
    accentColor: "#B91C1C",
    accentLight: "#FEE2E2",
    formGlow:    "0 32px 120px rgba(185,28,28,0.14), 0 8px 32px rgba(185,28,28,0.07)",
  },
};

function TerrainSVG({ terrain, far, mid, near }: { terrain: "hills" | "peaks"; far: string; mid: string; near: string }) {
  if (terrain === "hills") {
    return (
      <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,108 Q70,65 145,86 Q220,48 295,72 Q370,36 445,62 Q520,28 595,52 Q668,36 738,48 L800,46 L800,200 L0,200 Z" fill={far} />
        <path d="M0,138 Q85,102 165,122 Q255,86 340,110 Q425,76 510,100 Q595,84 680,102 Q745,93 800,90 L800,200 L0,200 Z" fill={mid} />
        <path d="M0,170 Q110,154 210,165 Q305,152 400,167 Q495,153 595,166 Q695,155 800,160 L800,200 L0,200 Z" fill={near} />
      </svg>
    );
  }
  return (
    <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0,122 L58,48 L112,92 L175,22 L232,76 L302,12 L372,66 L444,18 L504,60 L574,26 L634,64 L704,36 L754,56 L800,42 L800,200 L0,200 Z" fill={far} />
      <path d="M0,148 L65,90 L125,126 L188,68 L254,106 L335,54 L405,96 L482,65 L548,97 L618,63 L682,94 L752,73 L800,85 L800,200 L0,200 Z" fill={mid} />
      <path d="M0,172 L85,152 L175,168 L272,153 L372,170 L472,155 L572,169 L672,157 L800,164 L800,200 L0,200 Z" fill={near} />
    </svg>
  );
}

/* ─── Confidence tier system ─────────────────────────────── */

const CONF_TIERS = [
  { min: 85, color: "#059669", track: "#DCFCE7", glow: "rgba(5,150,105,0.15)",  label: "Excellent Match" },
  { min: 70, color: "#2551CC", track: "#EEF3FB", glow: "rgba(37,81,204,0.15)",  label: "Great Match"     },
  { min: 50, color: "#D97706", track: "#FEF3C7", glow: "rgba(217,119,6,0.15)",  label: "Mixed Tradeoffs" },
  { min: 0,  color: "#DC2626", track: "#FEE2E2", glow: "rgba(220,38,38,0.15)",  label: "High Tradeoffs"  },
] as const;

function getConfTier(score: number) {
  return CONF_TIERS.find(t => score >= t.min) ?? CONF_TIERS[CONF_TIERS.length - 1];
}

function DestinationHero({
  plan, context, onReset,
}: {
  plan: TripPlan;
  context: TripContext | null;
  onReset: () => void;
}) {
  const dest   = context?.destination ?? "Meghalaya";
  const theme  = DEST_HERO_THEMES[dest] ?? DEST_HERO_THEMES["Meghalaya"]!;
  const season = context?.season;

  // Confidence — same formula as TripConfidenceBlock
  const scoreNum     = parseInt(plan.tripFit.score);
  const rawScore     = scoreNum > 10 ? Math.min(scoreNum, 98) : Math.min(scoreNum * 10, 98);
  const warningCount = plan.realityCheck.filter(r => r.startsWith("⚠")).length;
  const confidence   = Math.max(45, rawScore - warningCount * 6);
  const tier         = getConfTier(confidence);

  const metaItems = [
    context ? `${context.days} Day${context.days !== 1 ? "s" : ""}` : null,
    context ? `${context.travelers} Traveller${context.travelers !== 1 ? "s" : ""}` : null,
    context?.budget?.formatted ?? null,
    plan.stay.bestFor[0] ?? null,
  ].filter(Boolean) as string[];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.018 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.75, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="relative overflow-hidden rounded-[32px] h-[460px] sm:h-[520px] shadow-[0_24px_80px_rgba(0,0,0,0.36),0_6px_20px_rgba(0,0,0,0.16)]"
    >
      {/* 1. Base gradient */}
      <div className="absolute inset-0" style={{ background: theme.gradient }} />

      {/* 2. Atmospheric depth orbs */}
      <div
        className="absolute -top-[18%] -left-[8%] w-[56%] h-[66%] pointer-events-none"
        style={{ background: theme.orb1, filter: "blur(78px)" }}
      />
      <div
        className="absolute top-[5%] -right-[12%] w-[48%] h-[56%] pointer-events-none"
        style={{ background: theme.orb2, filter: "blur(65px)" }}
      />

      {/* 3. Drifting mist */}
      <motion.div
        className="absolute left-[8%] top-[14%] w-[52%] h-[46%] pointer-events-none"
        style={{ background: theme.mistColor, filter: "blur(58px)" }}
        animate={{ x: [0, 24, 0], opacity: [0.65, 0.95, 0.65] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute right-[6%] top-[30%] w-[38%] h-[38%] pointer-events-none"
        style={{ background: theme.mistColor, filter: "blur(46px)", opacity: 0.45 }}
        animate={{ x: [0, -17, 0], opacity: [0.35, 0.60, 0.35] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 3.5 }}
      />

      {/* 4. Film grain */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-[0.032]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "160px 160px",
        }}
      />

      {/* 5. Terrain silhouette */}
      <TerrainSVG terrain={theme.terrain} far={theme.terrainFar} mid={theme.terrainMid} near={theme.terrainNear} />

      {/* 6. Deep gradient — taller content area needs more coverage */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `linear-gradient(to top, ${theme.overlayBottom} 0%, ${theme.overlayBottom.replace("0.97", "0.96")} 22%, ${theme.overlayBottom.replace("0.97", "0.84")} 42%, ${theme.overlayBottom.replace("0.97", "0.44")} 62%, ${theme.overlayBottom.replace("0.97", "0.10")} 78%, transparent 92%)` }}
      />

      {/* 7. Content */}
      <div className="relative h-full flex flex-col justify-between p-6 sm:p-8">

        {/* ── Top bar: region + season badge · plan-again ── */}
        <div className="flex items-start justify-between">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.48 }}
            className="flex flex-col gap-1"
          >
            <p className="text-[9px] font-bold tracking-[0.26em] uppercase" style={{ color: `${theme.textAccent}55` }}>
              Northeast India
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-white/85 text-[13px] font-bold tracking-tight">{dest}</span>
              {season && (
                <span
                  className="text-[9px] font-bold px-2 py-0.5 rounded-full leading-none"
                  style={{ background: theme.badgeBg, border: `1px solid ${theme.badgeBorder}`, color: theme.textAccent }}
                >
                  {season.name}
                </span>
              )}
            </div>
          </motion.div>

          <button
            onClick={onReset}
            className="print-hide shrink-0 text-[11px] text-white/28 border border-white/10 rounded-full px-3.5 py-1.5 hover:bg-white/8 transition-all font-medium backdrop-blur-sm"
          >
            <span className="inline-flex items-center gap-1.5">
              <InlineIcon name="arrow-left" size={11} strokeWidth={2} color="rgba(255,255,255,0.28)" />
              Plan Again
            </span>
          </button>
        </div>

        {/* ── Bottom dossier content ── */}
        <div className="flex flex-col gap-5">

          {/* Trip title block */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.72, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <p className="text-[9px] font-bold tracking-[0.24em] uppercase mb-2.5" style={{ color: `${theme.textAccent}60` }}>
              {theme.tagline}
            </p>
            <h1 className="text-[2.05rem] sm:text-[2.55rem] font-bold text-white leading-[1.09] tracking-[-0.018em]">
              {plan.tripTitle}
            </h1>
          </motion.div>

          {/* Meta strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.26, duration: 0.50 }}
            className="flex items-center flex-wrap"
          >
            {metaItems.map((item, i) => (
              <span key={i} className="flex items-center">
                <span className="text-[12.5px] font-medium" style={{ color: "rgba(255,255,255,0.52)" }}>{item}</span>
                {i < metaItems.length - 1 && (
                  <span className="mx-3 text-[10px]" style={{ color: "rgba(255,255,255,0.16)" }}>·</span>
                )}
              </span>
            ))}
          </motion.div>

          {/* ── Separator ── */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ delay: 0.34, duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="origin-left h-px w-full"
            style={{ background: "rgba(255,255,255,0.10)" }}
          />

          {/* ── Confidence row ── */}
          <motion.div
            className="flex items-start gap-6"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.38, duration: 0.55 }}
          >

            {/* Score + label */}
            <div className="flex flex-col gap-0.5 shrink-0 min-w-[100px]">
              <span
                className="text-[8.5px] uppercase tracking-[0.22em] font-bold mb-0.5"
                style={{ color: "rgba(255,255,255,0.24)" }}
              >
                Rhinotrek Confidence
              </span>
              <div className="flex items-baseline gap-1">
                <motion.span
                  initial={{ scale: 0.70, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.44, duration: 0.52, ease: "easeOut" }}
                  className="text-[3.4rem] font-extrabold leading-none tabular-nums tracking-[-0.04em]"
                  style={{ color: tier.color }}
                >
                  {confidence}
                </motion.span>
                <span
                  className="text-[1.4rem] font-bold leading-none mb-1"
                  style={{ color: tier.color, opacity: 0.55 }}
                >
                  %
                </span>
              </div>
              <span
                className="text-[13.5px] font-bold leading-none"
                style={{ color: tier.color }}
              >
                {tier.label}
              </span>
            </div>

            {/* Vertical divider */}
            <div
              className="self-stretch w-px shrink-0 mt-1"
              style={{ background: "rgba(255,255,255,0.10)" }}
            />

            {/* Reasons */}
            <div className="flex flex-col gap-2.5 flex-1 pt-7">
              {plan.tripFit.reasons.map((reason, i) => {
                const isOk = reason.startsWith("✓");
                const text = reason.replace(/^[✓⚠]\s*/, "");
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.46 + i * 0.09, duration: 0.40, ease: [0.25, 0.46, 0.45, 0.94] }}
                    className="flex items-start gap-2.5"
                  >
                    <span
                      className="text-[11px] leading-none mt-[3px] shrink-0 font-bold"
                      style={{ color: isOk ? theme.textAccent : "#FCD34D" }}
                    >
                      {isOk ? "✓" : "⚠"}
                    </span>
                    <span
                      className="text-[12.5px] font-medium leading-snug"
                      style={{ color: "rgba(255,255,255,0.60)" }}
                    >
                      {text}
                    </span>
                  </motion.div>
                );
              })}
            </div>

          </motion.div>

        </div>
      </div>
    </motion.div>
  );
}


function ConsciousTravelBlock() {
  const pillars = [
    { icon: "leaf",     label: "Local Homestays"  },
    { icon: "mountain", label: "Low Impact Routes" },
    { icon: "compass",  label: "Community First"   },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.42, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="rounded-3xl border border-[#BBF7D0] overflow-hidden shadow-[0_1px_4px_rgba(21,128,61,0.04)]"
    >
      <div className="bg-gradient-to-br from-[#F0FDF4] to-white px-6 py-5 flex flex-col gap-4">

        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "rgba(21,128,61,0.08)", border: "1px solid rgba(21,128,61,0.16)" }}
          >
            <InlineIcon name="leaf" size={14} strokeWidth={1.75} color="#15803D" />
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] mb-0.5" style={{ color: "rgba(21,128,61,0.60)" }}>
              Philosophy
            </p>
            <p className="text-[13.5px] font-bold text-[#1C2333] leading-tight">Conscious Travel</p>
          </div>
        </div>

        <p className="text-[13.5px] text-[#6B7280] leading-relaxed">
          This itinerary is built around locally-owned stays, community-led experiences, and travel
          practices that respect Northeast India&apos;s ecosystems and its people.
        </p>

        <div className="flex flex-wrap gap-2">
          {pillars.map(({ icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-1.5 bg-white border border-[#BBF7D0] rounded-full px-3 py-1.5"
            >
              <InlineIcon name={icon} size={11} strokeWidth={1.75} color="#15803D" />
              <span className="text-[11px] font-medium text-[#166534] leading-none">{label}</span>
            </div>
          ))}
        </div>

      </div>
    </motion.div>
  );
}

/* ─── Results ─────────────────────────────────────────────── */

function TripResults({ plan, context, onReset, onAskRhye }: { plan: TripPlan; context: TripContext | null; onReset: () => void; onAskRhye: () => void }) {
  const mood = MOOD_THEMES[context?.destination ?? "Meghalaya"] ?? MOOD_THEMES["Meghalaya"]!;

  const scoreNum     = parseInt(plan.tripFit.score);
  const scoreDisplay = scoreNum > 10 ? `${scoreNum}%` : `${scoreNum * 10}%`;
  const [openDay,    setOpenDay]    = useState<number>(plan.itinerary[0]?.day ?? 1);
  const [showCTA,    setShowCTA]    = useState(false);
  const [inspirationBannerDismissed, setInspirationBannerDismissed] = useState(false);
  const [copied,     setCopied]     = useState(false);
  const [sharing,    setSharing]    = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowCTA(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const before = () => setIsPrinting(true);
    const after  = () => setIsPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint",  after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint",  after);
    };
  }, []);

  async function handleShare() {
    const lines = [
      plan.tripTitle,
      context?.destination ?? "Northeast India",
      context ? `${context.datesLabel ?? `${context.startDateFormatted} – ${context.endDateFormatted}`} · ${context.days} Day${context.days !== 1 ? "s" : ""}` : "",
      context ? `${context.travelers} Traveller${context.travelers !== 1 ? "s" : ""}` : "",
      context ? `${context.budget.formatted} per person` : "",
      `Trip Match: ${scoreDisplay} — ${plan.tripFit.summary}`,
      "",
      "Planned with Rhinotrek",
    ].filter(Boolean);
    const text = lines.join("\n");

    setSharing(true);
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: plan.tripTitle, text });
      } else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2400);
      }
    } catch { /* user cancelled */ }
    finally { setSharing(false); }
  }

  function handleDownload() {
    flushSync(() => setIsPrinting(true));
    window.print();
    setIsPrinting(false);
  }

  function getPace(): string {
    const text = [...plan.tripFit.reasons, plan.tripFit.summary].join(" ").toLowerCase();
    if (/relaxed|leisurely|slow|unhurried/.test(text)) return "Relaxed";
    if (/adventure|active|trek|hiking|strenuous/.test(text)) return "Active";
    return "Comfortable";
  }

  function getBestFor(): string {
    return plan.tripFit.summary
      .replace(/^(great|perfect|ideal|best) for /i, "")
      .replace(/^(this trip is )?(great|perfect|ideal|best) for /i, "");
  }

  return (
    <div
      className={`relative min-h-screen pt-24 px-4 transition-[padding] duration-500 ${showCTA ? "pb-32 md:pb-20" : "pb-20"}`}
      style={{ background: mood.pageBg, transition: "background 0.6s ease" }}
    >
      {/* Ambient mood glow */}
      <div
        className="absolute top-0 inset-x-0 h-[520px] pointer-events-none z-0"
        style={{ background: mood.pageGlow }}
      />
      <div className="relative z-10 max-w-2xl mx-auto flex flex-col gap-6">

        {/* ── Dossier eyebrow ── */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="flex items-center justify-between px-1 pt-1"
        >
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: mood.accentColor }} />
            <span className="text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: mood.accentColor }}>
              Your Journey Dossier
            </span>
          </div>
          <span className="text-[10px] text-[#A8B5C8] font-medium tabular-nums">
            {context?.destination ?? "Northeast India"}{context?.days ? ` · ${context.days} day${context.days !== 1 ? "s" : ""}` : ""}
          </span>
        </motion.div>

        {/* ── Inspiration fit banner ── */}
        {context?.inspirationLocations && context.inspirationLocations.length > 0 && !inspirationBannerDismissed && (() => {
          const included = context.inspirationLocations!.filter((l) =>
            plan.itinerary.some((d) => matchesInspiration(d.location, l))
          );
          const dropped = context.inspirationLocations!.filter((l) => !included.includes(l));
          if (dropped.length === 0) return null;
          return (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="rounded-2xl border px-5 py-4"
              style={{ background: "rgba(88,199,178,0.07)", borderColor: "rgba(88,199,178,0.24)" }}
            >
              <p className="text-[13px] font-semibold text-[#0B1C1A]">
                We found more places than can comfortably fit into your trip. Here are the places I&apos;d prioritise.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {included.map((l) => (
                  <span key={l.id} className="text-[11.5px] font-medium text-[#0B1C1A] bg-white rounded-full px-2.5 py-1 border" style={{ borderColor: "rgba(88,199,178,0.30)" }}>
                    ✓ {l.name}
                  </span>
                ))}
                {dropped.map((l) => (
                  <span key={l.id} className="text-[11.5px] font-medium text-[#6B7280] bg-white/70 border border-[#DDE8F7] rounded-full px-2.5 py-1 line-through decoration-[#C8D9F5]">
                    {l.name}
                  </span>
                ))}
              </div>
              {plan.inspirationNote && (
                <p className="text-[12px] text-[#4B5563] font-light mt-2.5">{plan.inspirationNote}</p>
              )}
              <button
                type="button"
                onClick={() => setInspirationBannerDismissed(true)}
                className="mt-3 text-[12px] font-semibold"
                style={{ color: "#3FA890" }}
              >
                Continue →
              </button>
            </motion.div>
          );
        })()}

        {/* ── Cinematic Destination Hero ── */}
        <DestinationHero plan={plan} context={context} onReset={onReset} />

        {/* ── Field Notes ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.52, delay: 0.18, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="rounded-[32px] overflow-hidden shadow-[0_2px_20px_rgba(0,0,0,0.05),0_1px_4px_rgba(0,0,0,0.03)]"
          style={{ background: "white", border: `1px solid ${mood.cardBorder}` }}
        >

          {/* Card header — spacing replaces divider */}
          <div className="px-7 pt-7 pb-6 flex items-start gap-4">
            <PremiumIcon
              name="compass"
              size={18} containerSize={44} radius={15} strokeWidth={1.6}
              bg={mood.accentLight}
              border={mood.cardBorder}
              shadow={`0 1px 6px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.80)`}
              color={mood.accentColor}
            />
            <div>
              <p
                className="text-[9.5px] font-bold uppercase tracking-[0.22em] mb-1.5"
                style={{ color: mood.accentColor }}
              >
                Field Notes
              </p>
              <h2 className="text-[1.2rem] font-bold text-[#1C2333] leading-tight tracking-tight">
                Before You Go
              </h2>
              <p className="text-[13px] text-[#9CA3AF] mt-0.5 leading-snug">
                Written from experience, not travel forums
              </p>
            </div>
          </div>

          {/* Timeline items */}
          <div className="px-7 pb-8">
            {plan.realityCheck.map((item, i) => {
              const isWarn   = item.startsWith("⚠");
              const text     = item.replace(/^[✓⚠]\s*/, "").trim();
              const category = getRealityCategory(text, isWarn);
              const isLast   = i === plan.realityCheck.length - 1;

              const cat = category.toLowerCase();
              const nodeColor = (() => {
                if (cat.includes("road"))   return "#D97706";
                if (cat.includes("book") || cat.includes("accommodation")) return "#2563EB";
                if (cat.includes("weather") || cat.includes("temperature") || cat.includes("rain")) return "#F59E0B";
                if (cat.includes("permit")) return "#7C3AED";
                return mood.accentColor;
              })();

              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-16px" }}
                  transition={{ duration: 0.34, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.06 * i }}
                  className="flex items-stretch gap-5"
                >

                  {/* Left: node + number + connector */}
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className="w-[26px] h-[26px] rounded-full flex items-center justify-center flex-shrink-0"
                      style={{
                        background: `${nodeColor}12`,
                        border: `1.5px solid ${nodeColor}35`,
                        boxShadow: `0 0 0 4px ${nodeColor}07`,
                      }}
                    >
                      <div className="w-[9px] h-[9px] rounded-full" style={{ background: nodeColor }} />
                    </div>
                    <span
                      className="text-[8px] font-bold tabular-nums mt-[3px] leading-none"
                      style={{ color: `${nodeColor}38` }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {!isLast && (
                      <div
                        className="w-px flex-1 mt-2 rounded-full"
                        style={{
                          background: "linear-gradient(to bottom, rgba(28,35,51,0.10), rgba(28,35,51,0.02))",
                          minHeight: "20px",
                        }}
                      />
                    )}
                  </div>

                  {/* Right: category label + text */}
                  <div className={`flex flex-col gap-1.5 flex-1 min-w-0 pt-[3px] ${!isLast ? "pb-8" : ""}`}>
                    <span
                      className="text-[9.5px] font-bold uppercase tracking-[0.18em] leading-none"
                      style={{ color: nodeColor }}
                    >
                      {category}
                    </span>
                    <p className="text-[15px] text-[#1C2333] leading-relaxed">
                      {text}
                    </p>
                  </div>

                </motion.div>
              );
            })}
          </div>

        </motion.div>

        {/* Festival Alert */}
        {context && context.festivals.length > 0 && (
          <div className="rounded-3xl border border-[#DDE8F7] bg-[#EEF3FB] px-7 py-5 flex flex-col gap-3">
            <p className="text-base font-bold text-[#1C2333] tracking-tight">Festivals During Your Trip</p>
            {context.festivals.map((f) => (
              <div key={f.name} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <InlineIcon name="festival" size={15} strokeWidth={1.75} />
                  <p className="text-sm font-bold text-[#1C2333]">{f.name}</p>
                  <span className="text-xs bg-white border border-[#DDE8F7] text-[#A8B5C8] rounded-full px-2 py-0.5">{f.duration}</span>
                </div>
                <p className="text-xs text-[#6B7280] ml-7 leading-snug">{f.location} · {f.tip}</p>
              </div>
            ))}
          </div>
        )}

        {/* ── Conscious Travel ── */}
        <ConsciousTravelBlock />

        {/* Getting There — Premium Timeline */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          whileHover={{ y: -2, boxShadow: "0 8px 28px rgba(37,81,204,0.09), 0 1px 4px rgba(37,81,204,0.04)" }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.42, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="bg-white rounded-3xl border border-[#DDE8F7] shadow-[0_1px_4px_rgba(37,81,204,0.04)] px-6 py-6 flex flex-col gap-5"
        >
          <h2 className="text-[1.15rem] font-bold text-[#1C2333] tracking-tight">Getting There</h2>

          <div className="flex flex-col">
            {plan.transport.map((leg, i) => {
              const hint   = getTransportContext(leg);
              const isLast = i === plan.transport.length - 1;
              const parts  = leg.leg.split(/\s*[→\-–]\s*|\s+to\s+/i);
              const origin = parts[0]?.trim();
              const dest   = parts[1]?.trim();

              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-20px" }}
                  transition={{ duration: 0.38, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.08 * i }}
                  className="relative flex items-start gap-3"
                >
                  {/* Connector line */}
                  {!isLast && (
                    <motion.div
                      className="absolute left-[19px] top-11 bottom-0 w-px bg-gradient-to-b from-[#DDE8F7] via-[#DDE8F7]/50 to-transparent"
                      style={{ transformOrigin: "top" }}
                      initial={{ scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.20 + 0.08 * i }}
                    />
                  )}

                  {/* Transport icon badge */}
                  <div
                    className="relative z-10 flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center mt-0.5 overflow-hidden"
                    style={
                      isTaxiMode(leg.mode)
                        ? { background: "#EEF3FB", border: "1px solid rgba(221,232,247,0.80)", boxShadow: "0 1px 4px rgba(37,81,204,0.06)" }
                        : isFlightMode(leg)
                        ? { background: "rgba(53,94,157,0.10)", border: "1px solid rgba(53,94,157,0.20)", boxShadow: "0 1px 6px rgba(53,94,157,0.12)" }
                        : { background: "#EEF3FB", border: "1px solid rgba(221,232,247,0.80)", boxShadow: "0 1px 4px rgba(37,81,204,0.06)" }
                    }
                  >
                    {isTaxiMode(leg.mode) ? (
                      <Image
                        src="/taxi.png"
                        alt="Taxi"
                        width={38}
                        height={38}
                        className="object-contain scale-110"
                      />
                    ) : isFlightMode(leg) ? (
                      <InlineIcon name="plane" size={20} strokeWidth={1.5} color="#355E9D" />
                    ) : (
                      <InlineIcon name={getTransportIconName(leg)} size={18} strokeWidth={1.75} color="#355E9D" />
                    )}
                  </div>

                  {/* Segment card */}
                  <div className={`flex-1 bg-[#F9FBFF] rounded-2xl border border-[#DDE8F7] px-4 py-3.5 ${!isLast ? "mb-3" : ""}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1 min-w-0">
                        {origin && dest ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[0.9375rem] font-semibold text-[#1C2333]">{origin}</span>
                            <InlineIcon name="arrow-right" size={12} strokeWidth={2} color="#A8B5C8" />
                            <span className="text-[0.9375rem] font-semibold text-[#1C2333]">{dest}</span>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-[#1C2333]">{leg.leg}</span>
                        )}
                        {hint && (
                          <p className="text-[11px] text-[#6B7280] leading-snug">{hint}</p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        {leg.duration && (
                          <span className="text-[11px] text-[#A8B5C8] bg-white border border-[#DDE8F7] rounded-full px-2.5 py-1 whitespace-nowrap leading-none">
                            {leg.duration}
                          </span>
                        )}
                        <span className="text-base font-bold text-[#2551CC] tabular-nums">{leg.cost}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* ── Journey Map ── */}
        {(() => {
          const routeLocations = [
            "Guwahati",
            ...Array.from(new Set(plan.itinerary.map(d => d.location.split(",")[0].trim()))),
          ];
          return (
            <div className="bg-white rounded-3xl border border-[#DDE8F7] shadow-[0_1px_4px_rgba(37,81,204,0.04)] overflow-hidden result-card print-hide">

              {/* Header */}
              <div className="px-6 pt-5 pb-4 border-b border-[#EEF3FB]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[1.15rem] font-bold text-[#1C2333] tracking-tight">Journey Map</h2>
                    <p className="text-[12px] text-[#A8B5C8] mt-0.5 font-medium">
                      Click a pin to open that day · Tap day cards to see location
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold text-[#2551CC] bg-[#EEF3FB] px-2.5 py-1 rounded-full mt-0.5">
                    {plan.itinerary.length} stops
                  </span>
                </div>

                {/* Route breadcrumb strip */}
                <div className="flex items-center gap-1.5 mt-3.5 overflow-x-auto scrollbar-none pb-0.5">
                  {routeLocations.map((loc, i) => (
                    <div key={`${loc}-${i}`} className="flex items-center gap-1.5 flex-shrink-0">
                      {i > 0 && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="text-[#C8D9F5] flex-shrink-0">
                          <path d="M2 5h6M5.5 2.5L8 5l-2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                      <span
                        className={`text-[11px] font-semibold whitespace-nowrap ${
                          i === 0 ? "text-[#1C2333]" : "text-[#6B7280]"
                        }`}
                      >
                        {loc}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Map */}
              <div className="h-[300px] sm:h-[390px]">
                <JourneyMap
                  itinerary={plan.itinerary}
                  activeDay={openDay}
                  onDaySelect={(day) => {
                    setOpenDay(day);
                    setTimeout(() => {
                      document.getElementById(`day-${day}`)?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                    }, 800);
                  }}
                />
              </div>
            </div>
          );
        })()}

        {/* Stay */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          whileHover={{ y: -2, boxShadow: "0 8px 28px rgba(37,81,204,0.09), 0 1px 4px rgba(37,81,204,0.04)" }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.42, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="bg-white rounded-3xl border border-[#DDE8F7] shadow-[0_1px_4px_rgba(37,81,204,0.04)] px-6 py-5 flex flex-col gap-2"
        >
          <h2 className="text-[1.15rem] font-bold text-[#1C2333] tracking-tight">Where You&apos;ll Stay</h2>
          <div className="flex items-center gap-2.5 mt-1">
            <PremiumIcon name="hotel" size={16} containerSize={32} radius={10} strokeWidth={1.75} shadow="none" />
            <span className="text-lg font-bold text-[#1C2333]">{plan.stay.base}</span>
          </div>
          <p className="text-xl font-bold text-[#2551CC] tabular-nums">{plan.stay.priceRange}</p>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {plan.stay.bestFor.map((tag) => (
              <span key={tag} className="text-xs bg-[#F9FBFF] text-[#6B7280] rounded-full px-2.5 py-1 font-medium border border-[#DDE8F7]">{tag}</span>
            ))}
          </div>
        </motion.div>

        {/* Budget Estimate — Premium Spending Summary */}
        {(() => {
          const rows: { label: string; icon: string; val: string; color: string }[] = [
            { label: "Transport",  icon: "transport", val: context?.budget.breakdown.transport ?? plan.budget.transport,  color: "from-[#2551CC] to-[#4A6FDB]" },
            { label: "Stay",       icon: "stay",      val: context?.budget.breakdown.stay      ?? plan.budget.stay,       color: "from-[#059669] to-[#10B981]" },
            { label: "Food",       icon: "food",      val: context?.budget.breakdown.food      ?? plan.budget.food,       color: "from-[#D97706] to-[#F59E0B]" },
            { label: "Activities", icon: "activities",val: context?.budget.breakdown.local     ?? plan.budget.localTravel, color: "from-[#7C3AED] to-[#A78BFA]" },
          ];
          const mids  = rows.map((r) => parseMidpoint(r.val));
          const total = mids.reduce((a, b) => a + b, 0) || 1;

          return (
            <div className="bg-white rounded-3xl border border-[#DDE8F7] shadow-[0_1px_4px_rgba(37,81,204,0.04)] overflow-hidden">

              {/* Header */}
              <div className="relative px-6 pt-6 pb-5 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-[#EEF3FB] via-[#F4F8FF] to-white pointer-events-none" />
                <div className="absolute top-[-40px] right-[-20px] w-[180px] h-[180px] rounded-full bg-[#2551CC]/7 blur-[55px] pointer-events-none" />
                <div className="relative z-10">
                  <p className="text-[10px] font-bold text-[#A8B5C8]/80 uppercase tracking-[0.14em] mb-5">Your estimated spend</p>
                  {context ? (
                    <>
                      <motion.p
                        key={context.budget.formatted}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                        className="text-[2.5rem] font-bold text-[#1C2333] tabular-nums leading-none tracking-tight"
                      >
                        {context.budget.formatted}
                      </motion.p>
                      <p className="text-sm text-[#6B7280] mt-2.5 font-medium">
                        For {context.travelers} traveller{context.travelers !== 1 ? "s" : ""}
                        {" · "}{context.days} day{context.days !== 1 ? "s" : ""}
                      </p>
                    </>
                  ) : (
                    <p className="text-base font-bold text-[#6B7280]">Estimated cost breakdown</p>
                  )}
                </div>
              </div>

              {/* Category bars */}
              <div className="px-6 pb-6 pt-5 flex flex-col gap-4 border-t border-[#DDE8F7]/60">
                {rows.map(({ label, icon, val, color }, i) => {
                  const pct = Math.max(5, Math.round((mids[i] / total) * 100));
                  return (
                    <div key={label} className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <PremiumIcon name={icon} size={14} containerSize={28} radius={8} strokeWidth={1.75} shadow="none" />
                          <span className="text-[0.9375rem] font-medium text-[#1C2333]">{label}</span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-xs text-[#A8B5C8] tabular-nums w-7 text-right">{pct}%</span>
                          <span className="text-[0.9375rem] font-semibold text-[#1C2333] tabular-nums min-w-[80px] text-right">{val}</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-[#EEF3FB] rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: "0%" }}
                          whileInView={{ width: `${pct}%` }}
                          viewport={{ once: true, margin: "-30px" }}
                          transition={{ duration: 0.70, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.10 * i }}
                          className={`h-full rounded-full bg-gradient-to-r ${color}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          );
        })()}

        {/* Itinerary — Accordion */}
        <div className="flex flex-col gap-2.5">
          <h2 className="text-[1.15rem] font-bold text-[#1C2333] tracking-tight px-1 mb-2">Day-by-Day Journey</h2>

          {plan.itinerary.map((day) => {
            const isOpen = isPrinting || openDay === day.day;
            const theme  = getDayTheme(day.location, day.highlights);
            const ts     = THEME_STYLES[theme] ?? THEME_STYLES.Explore;
            const [morning, afternoon, evening] = distributeHighlights(day.highlights);
            const note   = getDayNote(day.location, day.highlights, plan.realityCheck);
            const fromInspiration = context?.inspirationLocations?.some((l) => matchesInspiration(day.location, l)) ?? false;
            const slots  = [
              { icon: "morning",   label: "Morning",   items: morning },
              { icon: "afternoon", label: "Afternoon", items: afternoon },
              { icon: "evening",   label: "Evening",   items: evening },
            ].filter(s => s.items.length > 0);

            return (
              <div
                key={day.day}
                id={`day-${day.day}`}
                className={`rounded-2xl border bg-white overflow-hidden transition-[border-color,box-shadow,transform] duration-200 ${
                  isOpen
                    ? "border-[#C8D9F5] shadow-[0_4px_20px_rgba(37,81,204,0.08)]"
                    : "border-[#DDE8F7] shadow-[0_1px_4px_rgba(37,81,204,0.03)] hover:border-[#C8D9F5]/60 hover:-translate-y-px hover:shadow-[0_4px_16px_rgba(37,81,204,0.07)]"
                }`}
              >
                {/* Card header — always visible, hidden on print */}
                <button
                  type="button"
                  onClick={() => setOpenDay(isPrinting ? day.day : isOpen ? -1 : day.day)}
                  className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#FAFBFF] transition-colors duration-150 print-hide"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex flex-col items-center justify-center transition-colors duration-200 ${
                      isOpen ? "bg-[#2551CC] text-white" : "bg-[#EEF3FB] text-[#2551CC]"
                    }`}>
                      <span className={`text-[8px] font-bold leading-none uppercase tracking-[0.08em] ${isOpen ? "text-white/60" : "text-[#2551CC]/50"}`}>Day</span>
                      <span className="text-sm font-extrabold leading-none">{day.day}</span>
                    </div>
                    <div className="flex flex-col gap-1 min-w-0">
                      <p className="text-[0.9375rem] font-bold text-[#1C2333] leading-tight truncate">{day.location}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border w-fit leading-none ${ts.bg} ${ts.text} ${ts.border}`}>
                          {theme}
                        </span>
                        {fromInspiration && (
                          <span
                            className="text-[9px] font-bold px-2 py-0.5 rounded-full border w-fit leading-none"
                            style={{ background: "rgba(88,199,178,0.12)", color: "#3FA890", borderColor: "rgba(88,199,178,0.30)" }}
                          >
                            ★ Your pick
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <motion.div
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.22, ease: "easeInOut" }}
                    className="flex-shrink-0 text-[#A8B5C8]"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </motion.div>
                </button>

                {/* Expandable body */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.26, ease: [0.4, 0, 0.2, 1] }}
                      style={{ overflow: "hidden" }}
                      className="accordion-body"
                    >
                      <div className="px-5 pb-5 pt-4 flex flex-col gap-4 border-t border-[#DDE8F7]/70">

                        {/* Time slots */}
                        {slots.map((slot, si) => (
                          <div key={slot.label} className="flex gap-3">
                            {/* Icon + connector line */}
                            <div className="flex flex-col items-center shrink-0 pt-0.5">
                              <InlineIcon name={slot.icon} size={15} strokeWidth={1.75} />
                              {si < slots.length - 1 && (
                                <div className="w-px flex-1 bg-gradient-to-b from-[#DDE8F7] to-[#DDE8F7]/20 mt-2 min-h-[16px]" />
                              )}
                            </div>
                            {/* Content */}
                            <div className="flex flex-col gap-1.5 pb-1 min-w-0">
                              <p className="text-[11px] font-medium text-[#A8B5C8] leading-none">{slot.label}</p>
                              {slot.items.map((item, ii) => (
                                <p key={ii} className="text-[0.9375rem] text-[#1C2333] leading-relaxed">{item}</p>
                              ))}
                            </div>
                          </div>
                        ))}

                        {/* Reality note */}
                        {note && (
                          <div className="flex items-start gap-2.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-3.5 py-3">
                            <InlineIcon name="alert" size={14} strokeWidth={1.75} color="#B7791F" className="shrink-0 mt-px" />
                            <p className="text-[11px] text-[#92400E] leading-snug">{note}</p>
                          </div>
                        )}

                        {/* Curated intel row */}
                        {(day.localTip || day.hiddenGem || day.avoidThis) && (
                          <div className="flex flex-col gap-2 pt-1">
                            {day.localTip && (
                              <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5" style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.16)" }}>
                                <span className="flex-shrink-0 text-[10px] font-bold uppercase tracking-[0.12em] mt-px" style={{ color: "#15803D" }}>Local Tip</span>
                                <p className="text-[11.5px] text-[#1C2333] leading-snug">{day.localTip}</p>
                              </div>
                            )}
                            {day.hiddenGem && (
                              <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5" style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.16)" }}>
                                <span className="flex-shrink-0 text-[10px] font-bold uppercase tracking-[0.12em] mt-px" style={{ color: "#4F46E5" }}>Hidden Gem</span>
                                <p className="text-[11.5px] text-[#1C2333] leading-snug">{day.hiddenGem}</p>
                              </div>
                            )}
                            {day.avoidThis && (
                              <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5" style={{ background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.14)" }}>
                                <span className="flex-shrink-0 text-[10px] font-bold uppercase tracking-[0.12em] mt-px" style={{ color: "#B91C1C" }}>Avoid This</span>
                                <p className="text-[11.5px] text-[#1C2333] leading-snug">{day.avoidThis}</p>
                              </div>
                            )}
                          </div>
                        )}

                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* ── RHYE CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.48, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="rounded-[28px] border border-[#EEF3FB] overflow-hidden print-hide"
          style={{ background: "linear-gradient(135deg, #fff8f9 0%, #fff4f6 50%, #fef0f2 100%)" }}
        >
          <div className="px-7 py-7 flex flex-col gap-5">
            {/* Header row */}
            <div className="flex items-start gap-4">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: "linear-gradient(135deg, #FF385C 0%, #E0324F 100%)" }}
              >
                <span className="text-[13px] font-black text-white tracking-[0.04em]">R</span>
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <p className="text-[15px] font-bold text-[#1C2333] leading-none">Questions about this trip?</p>
                <p className="text-[12.5px] text-[#6B7280] leading-relaxed">
                  RHYE knows your itinerary, season, budget, and travel style. Ask anything.
                </p>
              </div>
            </div>
            {/* Sample prompts */}
            <div className="flex flex-wrap gap-2">
              {["Is this route realistic?", "What should I pack?", "Is it family friendly?"].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onAskRhye()}
                  className="text-[12px] font-medium text-[#FF385C] border border-[#FFCDD6] rounded-full px-3.5 py-1.5 hover:bg-[#FF385C]/6 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
            {/* CTA button */}
            <button
              type="button"
              onClick={() => onAskRhye()}
              className="self-start flex items-center gap-2.5 bg-[#FF385C] hover:bg-[#e0324f] text-white text-[13.5px] font-semibold px-5 py-3 rounded-2xl transition-colors shadow-[0_2px_12px_rgba(255,56,92,0.30)]"
            >
              <span className="text-[11px] font-black tracking-[0.04em]">R</span>
              Ask RHYE
            </button>
          </div>
        </motion.div>

      </div>

      {/* ── Desktop: floating top-right action card ── */}
      <AnimatePresence>
        {showCTA && (
          <motion.div
            key="cta-desktop"
            initial={{ opacity: 0, x: 20, scale: 0.96 }}
            animate={{ opacity: 1, x: 0,  scale: 1    }}
            exit={{    opacity: 0, x: 16, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="print-hide hidden md:flex fixed top-[5.5rem] right-5 z-50 flex-col w-[188px] rounded-[20px] overflow-hidden bg-white/92 backdrop-blur-[24px] border border-[#E8EDF5] shadow-[0_8px_40px_rgba(14,22,64,0.11),0_2px_8px_rgba(14,22,64,0.06),inset_0_1px_0_rgba(255,255,255,0.95)]"
          >
            {/* Trip identity chip */}
            <div className="px-4 py-3.5 bg-gradient-to-b from-[#F4F7FD] to-transparent border-b border-[#EEF3FB]">
              <p className="text-[11px] font-bold text-[#1C2333] leading-snug line-clamp-2">{plan.tripTitle}</p>
              <p className="text-[10px] text-[#A8B5C8] font-medium mt-0.5 tabular-nums">
                {context?.days}d · {scoreDisplay} match
              </p>
            </div>

            {/* Action rows */}
            <div className="flex flex-col divide-y divide-[#F0F4FB]">

              {/* Share */}
              <button
                type="button"
                onClick={handleShare}
                disabled={sharing}
                className="flex items-center gap-3 px-4 py-[11px] hover:bg-[#F8FAFF] active:bg-[#EEF3FB] transition-colors duration-120 text-left"
              >
                <motion.div
                  animate={copied ? { scale: [1, 1.25, 1] } : {}}
                  transition={{ duration: 0.3 }}
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${copied ? "bg-emerald-100" : "bg-[#EEF3FB]"}`}
                >
                  {sharing ? <span className="text-[#A8B5C8] text-xs">···</span>
                    : copied ? <InlineIcon name="check2" size={13} strokeWidth={2.5} color="#059669" />
                    : <InlineIcon name="share" size={13} strokeWidth={1.75} color="#355E9D" />}
                </motion.div>
                <span className={`text-[12px] font-semibold transition-colors ${copied ? "text-emerald-600" : "text-[#1C2333]"}`}>
                  {copied ? "Copied!" : sharing ? "Sharing…" : "Share"}
                </span>
              </button>

              {/* Download PDF */}
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-3 px-4 py-[11px] hover:bg-[#F8FAFF] active:bg-[#EEF3FB] transition-colors duration-120 text-left"
              >
                <div className="w-7 h-7 rounded-full bg-[#EEF3FB] flex items-center justify-center shrink-0">
                  {isPrinting
                    ? <span className="text-[#A8B5C8] text-xs">···</span>
                    : <InlineIcon name="download" size={13} strokeWidth={1.75} color="#355E9D" />}
                </div>
                <span className="text-[12px] font-semibold text-[#1C2333]">
                  {isPrinting ? "Saving…" : "Download PDF"}
                </span>
              </button>
            </div>

            {/* Plan Again — subdued footer link */}
            <div className="px-4 py-2.5 border-t border-[#EEF3FB]">
              <button
                type="button"
                onClick={onReset}
                className="text-[10px] text-[#A8B5C8] hover:text-[#6B7280] transition-colors font-medium"
              >
                <span className="inline-flex items-center gap-1"><InlineIcon name="arrow-left" size={10} strokeWidth={2} color="#A8B5C8" />Plan Another Trip</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Mobile: bottom sticky action bar ── */}
      <AnimatePresence>
        {showCTA && (
          <motion.div
            key="cta-mobile"
            initial={{ opacity: 0, y: 56 }}
            animate={{ opacity: 1, y: 0  }}
            exit={{    opacity: 0, y: 56 }}
            transition={{ duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="print-hide flex md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/93 backdrop-blur-[24px] border-t border-[#E8EDF5]/70 shadow-[0_-6px_32px_rgba(14,22,64,0.10),inset_0_1px_0_rgba(255,255,255,0.92)]"
            style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 1.5rem))" }}
          >
            {/* Three equal action columns */}
            <div className="flex w-full divide-x divide-[#EEF3FB]">

              {/* Share */}
              <button
                type="button"
                onClick={handleShare}
                disabled={sharing}
                className="flex-1 flex flex-col items-center gap-1.5 pt-3.5 pb-1 hover:bg-[#F8FAFF] active:bg-[#EEF3FB] transition-colors"
              >
                <motion.div
                  animate={copied ? { scale: [1, 1.22, 1] } : {}}
                  transition={{ duration: 0.28 }}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${copied ? "bg-emerald-100" : "bg-[#EEF3FB]"}`}
                >
                  {sharing ? <span className="text-[#A8B5C8] text-xs">···</span>
                    : copied ? <InlineIcon name="check2" size={15} strokeWidth={2.5} color="#059669" />
                    : <InlineIcon name="share" size={15} strokeWidth={1.75} color="#355E9D" />}
                </motion.div>
                <span className={`text-[9px] font-bold uppercase tracking-[0.12em] transition-colors ${copied ? "text-emerald-600" : "text-[#6B7280]"}`}>
                  {copied ? "Copied" : "Share"}
                </span>
              </button>

              {/* Download PDF */}
              <button
                type="button"
                onClick={handleDownload}
                className="flex-1 flex flex-col items-center gap-1.5 pt-3.5 pb-1 hover:bg-[#F8FAFF] active:bg-[#EEF3FB] transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-[#EEF3FB] flex items-center justify-center">
                  {isPrinting
                    ? <span className="text-[#A8B5C8] text-xs">···</span>
                    : <InlineIcon name="download" size={15} strokeWidth={1.75} color="#355E9D" />}
                </div>
                <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#6B7280]">
                  {isPrinting ? "Saving" : "PDF"}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

/* ─── Trip request + assumptions bar ──────────────────────── */

function travelStyleFor(n: number): string {
  return n === 1 ? "Private / Solo" : n === 2 ? "Romantic / Couples" : n === 3 ? "Family" : "Group";
}

function buildContext(req: TripRequest): TripContext {
  const flexible = !req.startDate;
  const start = req.startDate ? parseISO(req.startDate) : addDays(new Date(), TRIP_DEFAULTS.flexibleLeadDays);
  const end = addDays(start, req.days - 1);
  const month = start.getMonth() + 1;
  const place = req.place && req.place !== req.destination ? req.place : "";
  return {
    days: req.days,
    travelers: req.travelers,
    origin: req.origin,
    destination: req.destination,
    startDateFormatted: format(start, "d MMM yyyy"),
    endDateFormatted: format(end, "d MMM yyyy"),
    datesLabel: flexible ? `Flexible dates · around ${format(start, "MMMM yyyy")}` : undefined,
    month,
    budget: computeBudget(req.budget as BudgetTier, req.days, req.travelers, req.destination),
    season: getSeasonData(req.destination, month),
    permit: PERMIT_INFO[req.destination] ?? PERMIT_INFO["Meghalaya"],
    festivals: getFestivals(req.destination, month),
    travelStyle: travelStyleFor(req.travelers),
    inspirationLocations: place ? [{ id: `place-${place}`, name: place, state: req.destination }] : undefined,
    flexibleDates: flexible,
    startISO: format(start, "yyyy-MM-dd"),
    endISO: format(end, "yyyy-MM-dd"),
  };
}

async function requestPlan(req: TripRequest, ctx: TripContext, signal?: AbortSignal): Promise<{ plan?: TripPlan; error?: string }> {
  const budgetMeta = BUDGET_LEVELS.find((l) => l.key === req.budget);
  try {
    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        origin:         req.origin,
        destination:    req.destination,
        // Flexible dates: send no dates; season context still comes from the assumed month.
        startDate:      ctx.flexibleDates ? undefined : ctx.startISO,
        endDate:        ctx.flexibleDates ? undefined : ctx.endISO,
        days:           req.days,
        budget:         req.budget,
        vibes:          [],
        travelStyle:    ctx.travelStyle,
        travelers:      req.travelers,
        budgetTier:     budgetMeta?.budgetTier,
        budgetStyle:    budgetMeta?.budgetStyle,
        budgetRange:    ctx.budget.formatted,
        seasonName:     ctx.season?.name ?? "",
        seasonNote:     ctx.season ? `${ctx.season.weather}. ${ctx.season.roads}` : "",
        permitRequired: ctx.permit.required,
        permitName:     ctx.permit.name,
        festivals:      ctx.festivals.map((f) => f.name),
        // The specific place searched for (e.g. Tawang) — the itinerary is built around it.
        inspirationLocations: (ctx.inspirationLocations ?? []).map((l) => ({ name: l.name, state: l.state })),
      }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error || "Something went wrong." };
    return { plan: data.plan };
  } catch (err) {
    if ((err as Error).name === "AbortError") return {};
    return { error: "Network error. Please try again." };
  }
}

function AdjustTripBar({
  request, context, onRegenerate,
}: {
  request: TripRequest;
  context: TripContext;
  onRegenerate: (req: TripRequest) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<TripRequest>(request);

  const summary = [
    request.place !== request.destination ? `${request.place}, ${request.destination}` : request.destination,
    `From ${request.origin}`,
    `${request.days} days`,
    `${request.travelers} traveller${request.travelers !== 1 ? "s" : ""}`,
    BUDGET_LEVELS.find((b) => b.key === request.budget)?.label ?? request.budget,
    context.datesLabel ?? `${context.startDateFormatted} – ${context.endDateFormatted}`,
  ];

  const field = "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink focus:outline-2 focus:outline-brand";

  return (
    <section aria-label="Trip details" className="print-hide border-b border-line bg-surface">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <ul className="flex flex-wrap gap-2" aria-label="Trip assumptions">
            {summary.map((s) => (
              <li key={s} className="rounded-full bg-sage/70 px-3 py-1.5 text-[13px] text-ink">{s}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => { setDraft(request); setOpen((o) => !o); }}
            aria-expanded={open}
            className="self-start sm:self-auto shrink-0 rounded-full border border-brand px-4 py-2 text-[14px] font-medium text-brand hover:bg-brand hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {open ? "Close" : "Adjust trip"}
          </button>
        </div>
        {!open && context.flexibleDates && (
          <p className="mt-2 text-[12.5px] text-ink-muted">
            Created with default details. Add your dates, group size and budget for a more accurate plan.
          </p>
        )}

        {open && (
          <form
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
            onSubmit={(e) => { e.preventDefault(); setOpen(false); onRegenerate(draft); }}
          >
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-ink-muted">Start date (optional)</span>
              <input
                type="date"
                className={field}
                value={draft.startDate ?? ""}
                min={format(new Date(), "yyyy-MM-dd")}
                onChange={(e) => setDraft({ ...draft, startDate: e.target.value || undefined })}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-ink-muted">Trip length</span>
              <select className={field} value={draft.days} onChange={(e) => setDraft({ ...draft, days: Number(e.target.value) })}>
                {Array.from({ length: 13 }, (_, i) => i + 2).map((d) => <option key={d} value={d}>{d} days</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-ink-muted">Travellers</span>
              <select className={field} value={draft.travelers} onChange={(e) => setDraft({ ...draft, travelers: Number(e.target.value) })}>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? "traveller" : "travellers"}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-ink-muted">Budget</span>
              <select className={field} value={draft.budget} onChange={(e) => setDraft({ ...draft, budget: e.target.value as BudgetKey })}>
                {BUDGET_LEVELS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
              </select>
            </label>
            <button
              type="submit"
              className="rounded-full bg-brand px-6 py-3 text-[15px] font-semibold text-white hover:bg-brand-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Regenerate trip
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

/* ─── Root component ──────────────────────────────────────── */

/**
 * Generates a trip as soon as it mounts, from the homepage search
 * (origin + destination) plus stated defaults. The results are the
 * existing Journey Dossier; "Adjust trip" regenerates with new details.
 */
export default function TripPlannerForm({ initialRequest }: { initialRequest: TripRequest }) {
  const router = useRouter();
  const [request, setRequest]         = useState<TripRequest>(initialRequest);
  const [tripContext, setTripContext] = useState<TripContext>(() => buildContext(initialRequest));
  const [loading, setLoading]         = useState(true);
  const [plan, setPlan]               = useState<TripPlan | null>(null);
  const [error, setError]             = useState("");
  const [rhyeOpen, setRhyeOpen]       = useState(false);

  // First generation on mount. Aborted on unmount (incl. React dev double-mount),
  // so only one request's result is ever applied.
  useEffect(() => {
    const controller = new AbortController();
    requestPlan(initialRequest, buildContext(initialRequest), controller.signal).then((r) => {
      if (controller.signal.aborted) return;
      if (r.plan) setPlan(r.plan);
      if (r.error) setError(r.error);
      setLoading(false);
    });
    return () => controller.abort();
  }, [initialRequest]);

  async function regenerate(next: TripRequest) {
    const ctx = buildContext(next);
    setRequest(next);
    setTripContext(ctx);
    setPlan(null);
    setError("");
    setLoading(true);
    window.scrollTo({ top: 0 });
    // Keep the URL in step so a refresh or shared link reproduces this trip.
    const params = new URLSearchParams({ from: next.origin, to: next.place, days: String(next.days), travellers: String(next.travelers), budget: next.budget });
    if (next.startDate) params.set("start", next.startDate);
    window.history.replaceState(null, "", `/plan?${params.toString()}`);
    const r = await requestPlan(next, ctx);
    if (r.plan) setPlan(r.plan);
    if (r.error) setError(r.error);
    setLoading(false);
  }

  const rhyeTripContext: Record<string, unknown> = plan ? {
    destination:  tripContext.destination,
    origin:       tripContext.origin,
    dates:        tripContext.datesLabel ?? `${tripContext.startDateFormatted} – ${tripContext.endDateFormatted}`,
    days:         tripContext.days,
    travelers:    tripContext.travelers,
    travelStyle:  tripContext.travelStyle,
    budget:       tripContext.budget?.formatted,
    season:       tripContext.season?.name,
    seasonNote:   tripContext.season?.weather,
    permit:       tripContext.permit,
    festivals:    tripContext.festivals?.map((f) => f.name),
    tripTitle:    plan.tripTitle,
    summary:      plan.summary,
    transport:    plan.transport,
    stay:         plan.stay,
    itinerary:    plan.itinerary,
    realityCheck: plan.realityCheck,
    mustVisit:    tripContext.inspirationLocations?.map((l) => l.name),
  } : {};

  return (
    <>
      {loading ? (
        <LoadingState origin={request.origin} place={request.place} />
      ) : error || !plan ? (
        <div className="mx-auto max-w-md px-5 pt-20 pb-28 text-center" role="alert">
          <h1 className="text-[1.5rem] font-bold text-ink">We couldn&apos;t create this trip</h1>
          <p className="mt-2 text-[15px] text-ink-muted">{error || "Something went wrong."}</p>
          <div className="mt-7 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => regenerate(request)}
              className="rounded-full bg-brand px-6 py-3 text-[15px] font-semibold text-white hover:bg-brand-hover transition-colors"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-full border border-line px-6 py-3 text-[15px] font-medium text-ink hover:bg-sage transition-colors"
            >
              New search
            </button>
          </div>
        </div>
      ) : (
        <>
          <AdjustTripBar key={JSON.stringify(request)} request={request} context={tripContext} onRegenerate={regenerate} />
          <TripResults plan={plan} context={tripContext} onReset={() => router.push("/")} onAskRhye={() => setRhyeOpen(true)} />
        </>
      )}

      {/* ── RHYE Floating Action Button (results only) ── */}
      <AnimatePresence>
        {plan && !rhyeOpen && !loading && (
          <motion.button
            key="rhye-fab"
            type="button"
            onClick={() => setRhyeOpen(true)}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.22, ease: [0.25, 0.46, 0.45, 0.94] }}
            whileHover={{ scale: 1.08, y: -2 }}
            whileTap={{ scale: 0.95 }}
            aria-label="Ask RHYE"
            className="print-hide fixed bottom-5 right-5 md:bottom-6 md:right-6 z-[55] w-14 h-14 rounded-full flex items-center justify-center select-none cursor-pointer bg-brand"
            style={{ boxShadow: "0 4px 18px rgba(36,84,56,0.35), 0 1px 3px rgba(0,0,0,0.10)" }}
          >
            <RhinoIcon size={30} />
          </motion.button>
        )}
      </AnimatePresence>

      <RhyeChat open={rhyeOpen} onClose={() => setRhyeOpen(false)} tripContext={rhyeTripContext} />
    </>
  );
}
