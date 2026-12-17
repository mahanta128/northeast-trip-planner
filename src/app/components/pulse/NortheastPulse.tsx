"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Heart } from "lucide-react";
import type { PulseComment } from "./types";
import styles from "./NortheastPulse.module.css";

/* Choreography (ms). A card lives 8 900 ms (700 in, 7 600 hold, 600 out; see the CSS
   module) and its slot takes the next card CYCLE ms after the last one entered. Slots
   start STAGGER ms apart, so at most three cards are ever on screen. */
const CYCLE = 9000;
const STAGGER = 3000;
const MAX_SLOTS = 3;
const TICK = 200;
/** First paint: the first two cards already shown, the third arriving. */
const START = 2 * STAGGER;
/** With Reduce Motion: all three cards fully in, rotation off. */
const START_STILL = 2 * STAGGER + 700;

const SLOT_CLASS = [styles.slot0, styles.slot1, styles.slot2];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Step sizes for successive passes; each pass visits every comment once in a different order. */
const STRIDES = [1, 5, 7, 11, 13, 3, 9, 15];

/** Comment index for the n-th card shown, deterministic so server and client agree. */
function commentIndex(n: number, total: number): number {
  const pass = Math.floor(n / total);
  const i = n % total;
  let stride = STRIDES[pass % STRIDES.length] % total || 1;
  if (gcd(stride, total) !== 1) stride = 1;
  return (i * stride + pass * 3) % total;
}

interface SlotCard {
  n: number;
  /** Negative animation delay: how far into its life the card was when mounted. */
  delay: number;
}

function cardsAt(elapsed: number, slots: number): (SlotCard | null)[] {
  return Array.from({ length: slots }, (_, s) => {
    const local = elapsed - s * STAGGER;
    if (local < 0) return null;
    const k = Math.floor(local / CYCLE);
    return { n: k * slots + s, delay: -(local - k * CYCLE) };
  });
}

const countFmt = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/**
 * "6 mo ago", counted from when the feed was taken. YouTube only gives
 * approximate ages ("1 year ago"), so a relative time is the honest format.
 */
function ago(iso: string | undefined, from: string | undefined): string | null {
  if (!iso || !from) return null;
  const days = (Date.parse(from) - Date.parse(iso)) / 86_400_000;
  if (!Number.isFinite(days) || days < 0) return null;
  if (days < 1) return "today";
  if (days < 7) return `${Math.floor(days)}d ago`;
  if (days < 30) return `${Math.floor(days / 7)} wk ago`;
  if (days < 365) return `${Math.max(1, Math.floor(days / 30.44))} mo ago`;
  return `${Math.floor(days / 365.25)} yr ago`;
}

/** Small play triangle: YouTube's red marks the source without a logo. */
function YouTubeMark() {
  return (
    <svg viewBox="0 0 8 9" width="8" height="9" aria-hidden="true" className="shrink-0 text-[#D93025]">
      <path d="M0 0v9l8-4.5z" fill="currentColor" />
    </svg>
  );
}

function PulseCard({ comment, now }: { comment: PulseComment; now?: string }) {
  const age = ago(comment.publishedAt, now);
  return (
    <article className="flex flex-col">
      <p className="flex items-center gap-2 text-[11.5px] font-semibold uppercase leading-none tracking-[0.14em] text-[#4A6152]">
        <span aria-hidden="true" className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#4A6152]" />
        {comment.state}
        {comment.illustrative && <span className="sr-only"> (illustrative comment)</span>}
      </p>
      <p className={`${styles.text} mt-3 text-[16.5px] leading-[1.6] text-[#1F2622]`}>{comment.text}</p>
      <footer className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 text-[13px] leading-none text-[#4B574F]">
        <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
          <YouTubeMark />
          <span className="sr-only">YouTube comment{comment.author ? " by" : ""}</span>
          {comment.author ? (
            <span className="truncate font-medium text-[#2E3A32]">@{comment.author}</span>
          ) : (
            <span aria-hidden="true">YouTube</span>
          )}
        </span>
        <span className="inline-flex shrink-0 items-center gap-2.5">
          {age && <time dateTime={comment.publishedAt}>{age}</time>}
          {typeof comment.likeCount === "number" && (
            <span className="inline-flex items-center gap-1">
              <Heart size={12.5} strokeWidth={2} aria-hidden="true" />
              {countFmt.format(comment.likeCount)}
              <span className="sr-only"> likes</span>
            </span>
          )}
          {comment.url && (
            <a
              href={comment.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open this comment on YouTube${comment.author ? ` by @${comment.author}` : ""} (opens in a new tab)`}
              className="relative -my-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-brand transition-colors hover:bg-white/70 after:absolute after:-inset-2.5 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
            </a>
          )}
        </span>
      </footer>
    </article>
  );
}

export interface NortheastPulseProps {
  comments: PulseComment[];
  eyebrow?: string;
  headline?: string;
  subheading?: string;
  /** Small print under the canvas, e.g. where the comments come from. */
  note?: ReactNode;
  /** ISO time the comments were fetched; relative ages count from it. */
  fetchedAt?: string;
}

/**
 * The Northeast Pulse: one sage panel, heading on top, and a canvas below
 * where up to three comment cards appear, rest and fade, one every ~3 seconds.
 * Pauses on hover, keyboard focus, the Pause button, when scrolled out of view
 * and when the tab is hidden. With Reduce Motion it starts paused with three
 * cards shown, and "Play motion" rotates them with fades only.
 */
export default function NortheastPulse({
  comments,
  eyebrow = "The Northeast Pulse",
  headline = "Every journey starts with a conversation.",
  subheading = "What people are saying about Northeast India.",
  note,
  fetchedAt,
}: NortheastPulseProps) {
  const slots = Math.min(MAX_SLOTS, comments.length);
  const sectionRef = useRef<HTMLElement>(null);
  const elapsedRef = useRef(START);
  const [cards, setCards] = useState(() => cardsAt(START, slots));

  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);

  const running = !userPaused && !hovered && !focused && inView && pageVisible && slots > 0;

  // Reduce Motion: start still, with every slot showing a card.
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    elapsedRef.current = START_STILL;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync with a media query
    setCards(cardsAt(START_STILL, slots));
    setUserPaused(true);
  }, [slots]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    const onVis = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // The clock only advances while running; CSS animations pause with it.
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      elapsedRef.current += now - last;
      last = now;
      const next = cardsAt(elapsedRef.current, slots);
      setCards((prev) => (next.every((c, i) => c?.n === prev[i]?.n) ? prev : next.map((c, i) => (c?.n === prev[i]?.n ? prev[i] : c))));
    }, TICK);
    return () => window.clearInterval(id);
  }, [running, slots]);

  const onBlur = useCallback((e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  }, []);

  const headingId = "northeast-pulse-heading";
  return (
    <section ref={sectionRef} aria-labelledby={headingId} className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
      <div className={`relative overflow-clip rounded-[28px] px-6 pb-7 pt-9 sm:px-10 sm:pb-9 sm:pt-12 lg:px-12 ${styles.panel}`}>
        <div className="relative max-w-[34rem]">
          <p className="text-[12px] font-semibold uppercase tracking-[0.24em] text-[#475A4C]">{eyebrow}</p>
          <h2 id={headingId} className="mt-4 text-[2.3rem] font-bold leading-[1.06] tracking-[-0.04em] text-[#1C3124] sm:text-[3.1rem]">
            {headline}
          </h2>
          <p className="mt-4 text-[1.05rem] leading-[1.6] text-[#4B574F]">{subheading}</p>
        </div>

        <div
          className={`relative mt-9 ${styles.canvas} ${running ? "" : styles.paused}`}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={onBlur}
        >
          <ul aria-label="Comments from YouTube" className="contents">
            {cards.map((c, s) =>
              c ? (
                <li key={`${s}-${c.n}`} className={`${styles.slot} ${SLOT_CLASS[s]}`}>
                  <div className={styles.card} style={{ animationDelay: `${c.delay}ms` }}>
                    <PulseCard comment={comments[commentIndex(c.n, comments.length)]} now={fetchedAt} />
                  </div>
                </li>
              ) : null,
            )}
          </ul>
        </div>

        <div className="relative mt-6 flex items-center justify-between gap-4">
          <p className="text-[13px] leading-snug text-[#4B574F]">{note}</p>
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-[#1C3124]/35 bg-white/40 px-5 text-[14.5px] font-medium text-[#1C3124] transition-colors hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {userPaused ? "Play motion" : "Pause motion"}
          </button>
        </div>
      </div>
    </section>
  );
}
