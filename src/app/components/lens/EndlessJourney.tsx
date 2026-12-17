"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { ArrowUpRight, Heart, Pause, Play } from "lucide-react";
import { LENS_ACCOUNTS, LENS_FETCHED_AT, LENS_POSTS, type LensPost } from "./types";
import styles from "./EndlessJourney.module.css";

const SERIF = "[font-family:var(--font-serif-display),Georgia,serif]";
/** Every frame is Instagram's minimum embed width, so a row's length depends only on its post count. */
const CARD_W = 326;
const GAP = 28;

export type JourneyVariant = "filmstrip" | "ribbon";

interface Row { posts: LensPost[]; dir: "left" | "right"; speed: number; label: string }

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const numFmt = new Intl.NumberFormat("en-GB");

declare global {
  interface Window { instgrm?: { Embeds: { process: () => void } } }
}

/** The most-liked posts, all time. A filmstrip deals them alternately into two rows so both carry strong posts. */
function rowsFor(variant: JourneyVariant): Row[] {
  const ranked = [...LENS_POSTS].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
  if (variant === "ribbon") return [{ posts: ranked.slice(0, 8), dir: "left", speed: 30, label: "Instagram posts" }];
  const top = ranked.slice(0, 12);
  return [
    // Complementary speeds: the upper row leads, the lower drifts back more slowly.
    { posts: top.filter((_, i) => i % 2 === 0), dir: "left", speed: 34, label: "Instagram posts, first row" },
    { posts: top.filter((_, i) => i % 2 === 1), dir: "right", speed: 22, label: "Instagram posts, second row" },
  ];
}

/**
 * "The Endless Journey": the most-liked public Instagram photo posts of
 * Northeast India, as official Instagram embeds drifting in a seamless loop.
 * Instagram serves each photo; Rhinotrek holds only the post link, creator,
 * place, like snapshot and date (lensFeed.json).
 *
 * Motion is one CSS transform per row. On touch screens, and with reduced
 * motion, rows become native swipeable scrollers instead.
 */
/** id: optional anchor (the homepage puts the header's "About" link, /#about, here). */
export default function EndlessJourney({ variant = "filmstrip", id }: { variant?: JourneyVariant; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [auto, setAuto] = useState(false); // decided on mount: fine pointer and motion allowed
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [near, setNear] = useState(false); // load Instagram only when the section is close
  const rows = rowsFor(variant);

  useEffect(() => {
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAuto(pointer.matches && !reduce.matches);
    update();
    pointer.addEventListener("change", update);
    reduce.addEventListener("change", update);
    return () => { pointer.removeEventListener("change", update); reduce.removeEventListener("change", update); };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nearIo = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); nearIo.disconnect(); } }, { rootMargin: "800px 0px" });
    const viewIo = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    nearIo.observe(el);
    viewIo.observe(el);
    return () => { nearIo.disconnect(); viewIo.disconnect(); };
  }, []);

  // New blockquotes (first load, copies added for the loop) need Instagram's script to turn them into embeds.
  useEffect(() => { if (near) window.instgrm?.Embeds.process(); }, [near, auto, variant]);

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby="journey-heading"
      className={`${styles.section} bg-surface-alt`}
      data-mode={auto ? "auto" : "manual"}
      data-paused={paused || !inView}
    >
      {near && <Script src="https://www.instagram.com/embed.js" strategy="afterInteractive" onReady={() => window.instgrm?.Embeds.process()} />}

      <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-12">
        <div className="max-w-2xl">
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-brand">The Endless Journey</p>
          <h2 id="journey-heading" className={`${SERIF} mt-3 text-[2.1rem] font-[630] leading-[1.08] tracking-[-0.03em] text-ink sm:text-[2.75rem]`}>
            The Northeast, through your lens.
          </h2>
          <p className="mt-4 text-[1.05rem] leading-[1.7] text-ink-muted">Extraordinary places. Captured by people who went there.</p>
        </div>
        {auto && (
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((p) => !p)}
            className="lg-glass inline-flex min-h-11 items-center gap-2 self-start rounded-full px-5 text-[14.5px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:self-auto"
          >
            {paused ? <Play size={16} strokeWidth={2} aria-hidden="true" /> : <Pause size={16} strokeWidth={2} aria-hidden="true" />}
            {paused ? "Play motion" : "Pause motion"}
          </button>
        )}
      </div>

      <div className={`${styles.rows} mt-10`}>
        {rows.map((row) => (
          <FilmRow key={row.label} row={row} auto={auto} near={near} />
        ))}
      </div>

      <p className="mx-auto mt-8 max-w-[1280px] px-5 text-[13px] leading-relaxed text-ink-muted sm:px-8 lg:px-12">
        The most-liked of {LENS_POSTS.length} Northeast photo posts we found on {LENS_ACCOUNTS} public Instagram accounts on{" "}
        {dateFmt.format(new Date(LENS_FETCHED_AT))}. Not an Instagram-wide ranking.{!auto && " Swipe to see more."}
      </p>
    </section>
  );
}

function FilmRow({ row, auto, near }: { row: Row; auto: boolean; near: boolean }) {
  const step = CARD_W + GAP;
  const shift = row.posts.length * step; // one full set: the copies then sit exactly where the originals began
  const style = {
    "--card-w": `${CARD_W}px`,
    "--gap": `${GAP}px`,
    "--shift": `${shift}px`,
    "--dur": `${(shift / row.speed).toFixed(1)}s`,
  } as React.CSSProperties;

  return (
    <div className={styles.viewport} style={style}>
      <ul aria-label={row.label} className={styles.track} data-dir={row.dir}>
        {row.posts.map((p) => <Frame key={p.id} post={p} near={near} />)}
        {auto && row.posts.map((p) => <Frame key={`copy-${p.id}`} post={p} near={near} copy />)}
      </ul>
    </div>
  );
}

/**
 * The embed is inert and a transparent link covers the frame: the whole frame
 * opens the post. Hover and keyboard focus (which never reach the page from
 * inside Instagram's frame) then pause the row and reveal the glass panel, and
 * on touch screens a swipe moves the row instead of the post's own carousel.
 */
function Frame({ post: p, near, copy = false }: { post: LensPost; near: boolean; copy?: boolean }) {
  const where = p.place === p.state ? p.state : `${p.place}, ${p.state}`;
  const likes = p.likes != null ? `${numFmt.format(p.likes)} likes on ${dateFmt.format(new Date(LENS_FETCHED_AT))}` : "likes hidden";
  return (
    <li className={styles.card} inert={copy} aria-hidden={copy || undefined}>
      <a
        href={p.url}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.hit}
        aria-label={`@${p.creator}, ${where}, ${likes}. Opens the post on Instagram in a new tab.`}
      />
      <div className={styles.frame} inert>
        {near ? (
          <blockquote
            className="instagram-media"
            data-instgrm-permalink={`${p.url}?utm_source=ig_embed`}
            data-instgrm-version="14"
            style={{ background: "#fff", border: 0, margin: 0, maxWidth: CARD_W, minWidth: CARD_W, width: CARD_W }}
          >
            <a href={p.url} target="_blank" rel="noopener noreferrer" className={styles.fallback}>
              View @{p.creator}’s post on Instagram
            </a>
          </blockquote>
        ) : (
          <div className={styles.skeleton} aria-hidden="true" />
        )}
      </div>

      <div className={styles.panel} aria-hidden="true">
        <p className="truncate text-[15px] font-semibold leading-tight">@{p.creator}</p>
        <p className="mt-1 truncate text-[13.5px] leading-tight text-white/90">{where}</p>
        <p className="mt-2.5 flex items-center gap-3 text-[13px] leading-none text-white/90">
          {p.likes != null && (
            <span className="inline-flex items-center gap-1.5">
              <Heart size={13} strokeWidth={2} aria-hidden="true" />
              <span>
                {numFmt.format(p.likes)}<span className="sr-only"> likes when we checked on {dateFmt.format(new Date(LENS_FETCHED_AT))}</span>
              </span>
            </span>
          )}
          <span className="ml-auto inline-flex min-h-8 items-center gap-1 font-medium text-white">
            Open on Instagram <ArrowUpRight size={14} strokeWidth={2} />
          </span>
        </p>
      </div>
    </li>
  );
}
