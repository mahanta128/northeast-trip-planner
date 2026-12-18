"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Script from "next/script";
import { ArrowUpRight, Heart } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import HeroExpand from "./HeroExpand";
import StarBorder from "../react-bits/StarBorder";
import Magnet from "../react-bits/Magnet";
import { slatCanvas, wordmarkTexture, bandTexture, type SlatLayer } from "./slat";
import type { LensPost } from "../lens/types";
import s from "./savarra.module.css";

gsap.registerPlugin(ScrollTrigger, CustomEase);

declare global {
  interface Window { instgrm?: { Embeds: { process: () => void } } }
}

const HERO = "/photos/dzukou-valley.jpg";
/** The Dzükou photo with the sky cut away (hills only, transparent sky). */
const HILLS = "/hero/dzukou-hills-cutout.webp";
const RHYE = "/rhye/rhye-mascot-refined.png";
const PLAN_HREF = "/plan-a-trip";

// Rhinotrek theme tokens (globals.css @theme)
const BRAND = "#245438";
const PAPER = "#FAF9F5";
const SAGE = "#E8EEE5";
const DARK = "#10241A";

const QUOTE =
  "Where clouds settle on the hills and every road bends toward a new valley, Rhinotrek plans the way through all eight states of the Northeast";

/** Instagram's minimum embed width, and the height we show of each embed (photo + header + likes row). */
const IG_W = 326;
const IG_H = 470;
/** Desktop layout is drawn on a 1440 × 900 frame; 1 u = one frame pixel. */
const BP = 992;

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const numFmt = new Intl.NumberFormat("en-GB");

export interface SavarraHomeProps {
  /** Instagram posts for the "Why the Northeast captivates" cards (the first three are shown). */
  posts: LensPost[];
  postsFetchedAt: string;
  postsAccounts: number;
  /** Rendered under RHYE in the dark prologue: The Northeast Pulse (YouTube comments). */
  pulse?: ReactNode;
}

/**
 * Rhinotrek homepage, after the MotionSites "Savarra" layout:
 * 1. a sticky Dzükou hero with a slat "RHINOTREK" wordmark that shrinks into
 *    a window over line-drawn hills as you scroll,
 * 2. a dark prologue whose quote lights up letter by letter, RHYE walking the
 *    ridge, and The Northeast Pulse below,
 * 3. "Why the Northeast captivates", with Instagram posts flying in.
 * Every "Plan a trip" link goes to /plan-a-trip.
 */
export default function SavarraHome({ posts, postsFetchedAt, postsAccounts, pulse }: SavarraHomeProps) {
  const root = useRef<HTMLDivElement>(null);
  const [igNear, setIgNear] = useState(false);
  const cards = posts.slice(0, 3);

  // Load Instagram's embed script only when the cards are close.
  useEffect(() => {
    const el = root.current?.querySelector("[data-why]");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setIgNear(true); io.disconnect(); }
    }, { rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => { if (igNear) window.instgrm?.Embeds.process(); }, [igNear]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    const cv = (sel: string) => el.querySelector(sel) as HTMLCanvasElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktop = window.innerWidth >= BP;
    const cleanups: (() => void)[] = [];
    let ctx: gsap.Context | undefined;
    let cancelled = false;

    CustomEase.create("rtInOut", "0.76,0,0.24,1");
    CustomEase.create("rtOut", "0.25,1,0.5,1");

    // Instagram cards scale with the 1440 × 900 frame on desktop.
    const setScale = () => {
      const u = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
      el.style.setProperty("--ig-s", String(desktop ? u * 0.78 : Math.min(1, (window.innerWidth - 40) / IG_W)));
    };
    setScale();

    // Crossing the breakpoint reloads the page (the layouts differ too much to morph).
    const onResize = () => {
      if ((window.innerWidth >= BP) !== desktop) window.location.reload();
      else setScale();
    };
    window.addEventListener("resize", onResize);
    cleanups.push(() => window.removeEventListener("resize", onResize));

    const start = async () => {
      await document.fonts.ready;
      if (cancelled) return;
      const geist = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim() || "system-ui";

      // ── Slat scenes ──
      const cols = desktop ? 240 : 150;
      const word: SlatLayer = {
        src: wordmarkTexture("RHINOTREK", geist, cols),
        rect: [0, 0, 1, 1],
        grid: [cols, 60],
        levels: reduce ? { blackPoint: 255, whitePoint: 0 } : { blackPoint: 256, whitePoint: 255 },
        fill: PAPER,
      };
      const wordScene = slatCanvas(cv("[data-wordmark]"), [word]);

      const overHills: SlatLayer = {
        src: HILLS, rect: [0, 0.42, 1, 0.58], grid: [160, 110],
        levels: { blackPoint: 0, whitePoint: 170 }, fill: DARK, cut: 0.02, solid: 0.22,
      };
      const overRhye: SlatLayer = {
        src: RHYE, rect: [0.835, 0.527, 0.05, 0], aspect: 245 / 334, grid: [44, 60],
        levels: { blackPoint: 20, whitePoint: 235 }, fill: DARK,
      };
      const overScene = desktop ? slatCanvas(cv("[data-intro-over]"), [overHills, overRhye]) : null;

      const proHills: SlatLayer = {
        src: HILLS, rect: [-0.04, 0.5, 1.08, 0.5], grid: [200, 120],
        levels: { blackPoint: 200, whitePoint: 25 }, fill: PAPER, fillOpacity: 0.42, cut: 0.02, fade: 0.45,
      };
      const proRhye: SlatLayer = {
        src: RHYE, rect: desktop ? [0.14, 0.45, 0.07, 0] : [0.08, 0.5, 0.16, 0], aspect: 245 / 334, grid: [44, 60],
        levels: { blackPoint: 230, whitePoint: 25 }, fill: PAPER, flipX: true, offset: { x: 0, y: 0 },
      };
      const proScene = slatCanvas(cv("[data-prologue-canvas]"), [proHills, proRhye]);

      const bandScene = slatCanvas(cv("[data-band]"), [{
        src: bandTexture(), rect: [0, 0, 1, 1], grid: [150, 40],
        levels: { blackPoint: 255, whitePoint: 0 }, fill: SAGE, cut: 0.02,
      }]);

      const hidden = { blackPoint: 256, whitePoint: 255, gamma: 0.6, threshold: 232 };
      const shown = { blackPoint: 30, whitePoint: 235, gamma: 0.6, threshold: 232 };
      const whyLeft: SlatLayer = {
        src: HILLS, rect: desktop ? [-0.16, 0.79, 0.62, 0.21] : [-0.2, 0.955, 0.9, 0.045], grid: [170, 80], fadeX: 0.28,
        levels: { ...(reduce ? shown : hidden) }, fill: BRAND, cut: 0.02,
      };
      const whyRight: SlatLayer = {
        src: HILLS, rect: desktop ? [0.6, 0.8, 0.56, 0.2] : [0.4, 0.0, 0.8, 0.03], grid: [140, 30], flipX: true, fadeX: 0.28,
        levels: { ...(reduce ? shown : hidden) }, fill: BRAND, cut: 0.02,
      };
      const whyScene = desktop ? slatCanvas(cv("[data-why-canvas]"), [whyLeft, whyRight]) : null;

      cleanups.push(() => [wordScene, overScene, proScene, bandScene, whyScene].forEach((sc) => sc?.destroy()));

      // The floating "Plan a Trip" pill takes over once the hero (and its nav pill) starts to shrink away.
      const sticky = q("[data-sticky-plan]")[0];
      const stickyST = ScrollTrigger.create({
        trigger: q("[data-hero-area]")[0],
        start: () => `top+=${window.innerHeight * (0.15 + (desktop ? 1.8 : 1.3) + 0.05)} top`,
        end: "max",
        onToggle: (self) => {
          sticky?.toggleAttribute("data-on", self.isActive);
          sticky?.querySelector("a")?.setAttribute("tabindex", self.isActive ? "0" : "-1");
        },
      });
      cleanups.push(() => stickyST.kill());
      if (reduce) { ScrollTrigger.refresh(); return; }

      ctx = gsap.context(() => {
        // ── Load ──
        gsap.to(word.levels, { blackPoint: 255, whitePoint: 0, duration: 1.6, delay: 0.35, ease: "rtOut" });
        gsap.from(q("[data-hero-letter]"), {
          yPercent: 18, opacity: 0, filter: "blur(10px)", duration: 1.1, ease: "power3.out",
          stagger: 0.095, delay: 0.2,
        });
        gsap.from(q("[data-nav] > *, [data-info] > *"), {
          yPercent: 60, opacity: 0, duration: 1.2, delay: 0.3, stagger: 0.1, ease: "rtOut",
        });

        // ── Hero scroll: slow push-in, the type lifts away, then the hero shrinks into a window ──
        const area = q("[data-hero-area]")[0];
        // The hero sits 15vh under the opening ScrollExpand (see .heroAfterExpand): its
        // scroll story starts at the handover, \`vhIn\` screens into the hero area after that.
        const at = (vhIn: number) => () => `top+=${window.innerHeight * (0.15 + vhIn)} top`;
        gsap.fromTo(q("[data-hero-stage]"), { scale: 1.14 }, {
          scale: 1, ease: "none",
          scrollTrigger: { trigger: area, start: at(0), end: at(desktop ? 2 : 1.3), scrub: 0.25 },
        });
        gsap.to(q("[data-wordmark-wrap]"), {
          yPercent: desktop ? -100 : -60, scale: desktop ? 0.5 : 1, opacity: 0, ease: "none",
          scrollTrigger: { trigger: area, start: at(desktop ? 0 : 0.45), end: at(desktop ? 1 : 1.05), scrub: 0.25 },
        });
        gsap.timeline({
          scrollTrigger: { trigger: area, start: at(desktop ? 1.8 : 1.3), end: "bottom bottom", scrub: 1 },
        })
          .to(q("[data-hero-w]"), { scale: desktop ? 0.3 : 0.55, ease: "rtOut", duration: 1 }, 0)
          .to(q("[data-hero-s]"), { opacity: 0, ease: "none", duration: 0.33 }, 0);

        if (overScene) {
          gsap.to(overHills.levels, {
            blackPoint: 10, whitePoint: 150, ease: "none",
            scrollTrigger: { trigger: cv("[data-intro-over]"), start: "50% bottom", end: "bottom top", scrub: true },
          });
        }

        // ── Prologue: the quote lights up letter by letter; RHYE walks the ridge ──
        const scene = q("[data-prologue-scene]")[0];
        gsap.from(q("[data-quote] [data-ch]"), {
          opacity: 0.1, stagger: 0.1, ease: "rtOut",
          scrollTrigger: { trigger: scene, start: "top 75%", end: "bottom 60%", scrub: true },
        });
        gsap.from(q("[data-prologue-label] span"), {
          scale: 0, opacity: 0, duration: 1.2, stagger: 0.05, ease: "rtOut",
          scrollTrigger: { trigger: q("[data-prologue-label]")[0], start: "top bottom" },
        });
        gsap.to(proRhye.offset!, {
          x: desktop ? 0.58 : 0.62, ease: "none",
          scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", scrub: true },
        });

        // ── Why the Northeast ──
        const why = q("[data-why]")[0];
        gsap.from(q("[data-why-label] span"), {
          scale: 0, opacity: 0, duration: 1.2, stagger: 0.05, ease: "rtOut",
          scrollTrigger: { trigger: why, start: "top 70%" },
        });
        gsap.to([whyLeft.levels, whyRight.levels], {
          blackPoint: shown.blackPoint, whitePoint: shown.whitePoint, ease: "none",
          scrollTrigger: { trigger: why, start: "top 80%", end: desktop ? "top -60%" : "bottom bottom", scrub: true },
        });

        if (desktop) {
          gsap.fromTo(q("[data-why-title]"), { scale: 0 }, {
            scale: 1, ease: "rtInOut",
            scrollTrigger: { trigger: why, start: "top 70%", end: "top -40%", scrub: true },
          });
          // Cards fly in tilted from the right and settle into place, one after another.
          let seed = 3;
          const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
          const tl = gsap.timeline({ scrollTrigger: { trigger: why, start: "top top", end: "bottom bottom", scrub: true } });
          q("[data-card]").forEach((card: HTMLElement, i: number) => {
            const sign = () => (rand() > 0.5 ? 1 : -1);
            const rx = (10 * rand() + 20) * sign(), ry = 5 * sign(), rot = (5 * rand() + 5) * sign();
            tl.fromTo(card, {
              x: () => window.innerWidth - card.getBoundingClientRect().left + 40,
              xPercent: rx, yPercent: ry + 40 + (i % 2 === 0 ? 15 : -15), rotation: rot,
            }, { x: 0, xPercent: 0, yPercent: 0, rotation: 0, ease: "rtOut", duration: 1 }, i * 0.45);
          });
          tl.to({}, { duration: 0.35 });
        } else {
          q("[data-card]").forEach((card: HTMLElement) => {
            gsap.from(card, {
              scale: 0.6, rotateY: -60, rotate: -12, opacity: 0, duration: 1.2, ease: "rtOut", transformPerspective: 1000,
              scrollTrigger: { trigger: card, start: "top 92%", toggleActions: "play none none reset" },
            });
          });
        }

        // ── Magnetic buttons ──
        if (window.matchMedia("(hover: hover)").matches) {
          q("[data-magnetic]").forEach((b: HTMLElement) => {
            const move = (e: MouseEvent) => {
              const r = b.getBoundingClientRect();
              const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
              gsap.to(b, { x: dx * 0.35, y: dy * 0.35, rotate: (dx / r.width) * 4, duration: 0.6, ease: "power3.out" });
            };
            const leave = () => gsap.to(b, { x: 0, y: 0, rotate: 0, duration: 1.2, ease: "elastic.out(1, .3)" });
            b.addEventListener("mousemove", move);
            b.addEventListener("mouseleave", leave);
            cleanups.push(() => { b.removeEventListener("mousemove", move); b.removeEventListener("mouseleave", leave); });
          });
        }
      }, el);
      ScrollTrigger.refresh();
    };
    start();

    return () => {
      cancelled = true;
      ctx?.revert();
      cleanups.forEach((f) => f());
    };
  }, []);

  return (
    <div
      ref={root}
      className={s.page}
      style={{ "--ig-w": `${IG_W}px`, "--ig-h": `${IG_H}px` } as React.CSSProperties}
    >
      {igNear && (
        <Script src="https://www.instagram.com/embed.js" strategy="afterInteractive" onReady={() => window.instgrm?.Embeds.process()} />
      )}

      {/* ── 0 · Opening: the photo card expands on a black stage, then hands over to the hero ── */}
      <HeroExpand src={HERO} />

      {/* Floating "Plan a Trip": hidden over the hero (its nav has one), shown for the rest of the page. */}
      <div className={s.stickyPlan} data-sticky-plan>
        <StarBorder
          as={Link}
          href={PLAN_HREF}
          tabIndex={-1}
          className={`${s.lbl} ${s.starPill}`}
          color="#ffffff"
          trailColor="#ffffff"
          duration={4}
          direction="clockwise"
          stars={1}
          trailLength={0.3}
          thickness={1}
          radius={12}
          glow={0.6}
          hover="lap"
          sparkle={false}
          clickPulse
          theme="dark"
        >
          Plan a Trip
        </StarBorder>
      </div>

      {/* ── 1 · Hero ── */}
      <section className={`${s.heroArea} ${s.heroAfterExpand}`} data-hero-area id="top">
        <div className={s.heroW} data-hero-w>
          <div className={s.heroStage} data-hero-stage>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.heroPhoto} src={HERO} alt="" fetchPriority="high" />
            <p className={s.heroTitle} aria-hidden>
              {[..."NORTHEAST"].map((ch, i) => <span key={i} data-hero-letter>{ch}</span>)}
            </p>
            {/* The same photo with the sky cut away, so the title sinks behind the ridge. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.heroPhoto} src={HILLS} alt="" />
          </div>
          <div className={s.heroS} data-hero-s>
            <nav className={s.nav} data-nav aria-label="Main">
              <div className={s.navLeft}>
                <a href="#prologue" className={`${s.lbl} ${s.menu}`} data-magnetic>
                  <span className={s.burger} aria-hidden /> About
                </a>
                <a href="#why" className={`${s.lbl} ${s.hideMobile}`}>Photos</a>
              </div>
              <Link href="/" className={s.logo} aria-label="Rhinotrek home">RHINOTREK</Link>
              <div className={s.navRight}>
                <StarBorder
                  as={Link}
                  href={PLAN_HREF}
                  className={`${s.lbl} ${s.starPill}`}
                  data-magnetic
                  color="#ffffff"
                  trailColor="#ffffff"
                  duration={4}
                  direction="clockwise"
                  stars={1}
                  trailLength={0.3}
                  thickness={1}
                  radius={12}
                  glow={0.6}
                  hover="lap"
                  sparkle={false}
                  clickPulse
                  theme="dark"
                >
                  Plan a Trip
                </StarBorder>
              </div>
            </nav>

            <h1 className="sr-only">Rhinotrek: explore Northeast India</h1>

            <div className={s.wordmarkW} data-wordmark-wrap aria-hidden>
              <canvas className={s.wordmark} data-wordmark />
            </div>


            <div className={s.info} data-info>
              <div><b className={s.lbl}>Eight states</b><span className={s.lbl}>One journey</span></div>
              <div><b className={s.lbl}>Reality-checked</b><span className={s.lbl}>Air · rail · road</span></div>
              <div>
                <div className={s.rhyeWord}>
                  <b className={s.lbl}>RHYE</b>
                  {/* Tiny RHYE leaning on his name; drifts toward the cursor (React Bits Magnet). */}
                  <Magnet wrapperClassName={s.rhyeMagnet} padding={70} magnetStrength={4} maxOffset={10} tilt={8}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className={s.rhyeLean} src={RHYE} alt="" width={245} height={334} />
                  </Magnet>
                </div>
                <span className={s.lbl}>Your travel companion</span>
              </div>
            </div>
          </div>
        </div>
        <canvas className={s.introOver} data-intro-over aria-hidden />
      </section>

      {/* ── 2 · Prologue: quote, RHYE on the ridge, then The Northeast Pulse ── */}
      <section className={s.prologue} id="prologue" aria-label="About Rhinotrek">
        <div className={s.prologueScene} data-prologue-scene>
          <canvas className={s.prologueCanvas} data-prologue-canvas aria-hidden />
          <p className={s.quote} data-quote aria-label={QUOTE}>
            {QUOTE.toUpperCase().split(" ").map((w, wi) => (
              <span key={wi} className={s.qWord} aria-hidden>
                {[...w].map((ch, ci) => <span key={ci} data-ch>{ch}</span>)}{" "}
              </span>
            ))}
          </p>
          <p className={`${s.lbl} ${s.prologueLabel}`} data-prologue-label>
            <span>What</span> <span>travellers</span> <span>say</span>
          </p>
        </div>
        {pulse && <div className={s.pulse}>{pulse}</div>}
      </section>
      <canvas className={s.band} data-band aria-hidden />

      {/* ── 3 · Why the Northeast captivates ── */}
      <section className={s.why} data-why id="why" aria-labelledby="why-heading">
        <div className={s.whySticky}>
          <canvas className={s.whyCanvas} data-why-canvas aria-hidden />
          <div className={s.whyFrame}>
            <div className={s.whyTitleBlock} data-why-title>
              <p className={`${s.lbl} ${s.whyLabel}`} data-why-label><span>Through</span> <span>your</span> <span>lens</span></p>
              <h2 className={s.whyTitle} id="why-heading">
                <span>Why the</span>
                <span>Northeast</span>
                <span className={s.indent}>captivates</span>
              </h2>
              <p className={s.whyNote}>
                Most-liked Northeast photos from {postsAccounts} public Instagram accounts, checked {dateFmt.format(new Date(postsFetchedAt))}.
              </p>
            </div>
            {cards.map((p, i) => (
              <InstagramCard key={p.id} post={p} near={igNear} className={s[`c${i + 1}`]} fetchedAt={postsFetchedAt} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * One public Instagram post as Instagram's own embed, scaled to fit the card.
 * The embed is inert and a transparent link covers the card, so the whole
 * card opens the post (as in The Endless Journey).
 */
function InstagramCard({ post: p, near, className, fetchedAt }: { post: LensPost; near: boolean; className?: string; fetchedAt: string }) {
  const where = p.place === p.state ? p.state : `${p.place}, ${p.state}`;
  const likes = p.likes != null ? `${numFmt.format(p.likes)} likes on ${dateFmt.format(new Date(fetchedAt))}` : "likes hidden";
  return (
    <div className={`${s.card} ${className ?? ""}`} data-card>
      <a
        href={p.url}
        target="_blank"
        rel="noopener noreferrer"
        className={s.cardHit}
        aria-label={`@${p.creator}, ${where}, ${likes}. Opens the post on Instagram in a new tab.`}
      />
      <div className={s.cardFrame} inert>
        <div className={s.cardScale}>
          {near ? (
            <blockquote
              className="instagram-media"
              data-instgrm-permalink={`${p.url}?utm_source=ig_embed`}
              data-instgrm-version="14"
              style={{ background: "#fff", border: 0, margin: 0, maxWidth: IG_W, minWidth: IG_W, width: IG_W }}
            >
              <a href={p.url} target="_blank" rel="noopener noreferrer">View @{p.creator}’s post on Instagram</a>
            </blockquote>
          ) : (
            <div className={s.cardSkeleton} />
          )}
        </div>
      </div>
      <div className={s.cardInfo} aria-hidden>
        <span className={`${s.lbl} ${s.cardTag}`}>{where}</span>
        <span className={s.cardMeta}>
          {p.likes != null && (
            <span className={s.cardLikes}><Heart size={12} strokeWidth={2} />{numFmt.format(p.likes)}</span>
          )}
          <span className={s.arrow}><ArrowUpRight size={15} strokeWidth={2} /></span>
        </span>
      </div>
    </div>
  );
}

