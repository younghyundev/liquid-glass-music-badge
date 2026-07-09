"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import BackgroundFX from "./BackgroundFX";
import GlassButton from "./GlassButton";
import { SHOWCASE_TRACKS, buildPlayerSvgUrl, type ShowcaseTrack } from "../showcase-tracks";

gsap.registerPlugin(ScrollTrigger);

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ── Marquee items ── */
const MARQUEE_ITEMS = [
  "SVG output",
  "No JavaScript",
  "README compatible",
  "Edge-rendered",
  "YouTube metadata",
  "Liquid glass",
  "Animated visualizer",
  "One-click embed",
  "Custom overrides",
  "Sub-second render",
  "920 × 424 px",
  "Zero dependencies",
];

/* ========================================================================
   Root — Lenis smooth scroll + GSAP ticker sync
   (cinematic-gsap-lenis-motion-system skill)
   ======================================================================== */

export default function LandingExperience() {
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const lenis = new Lenis({ lerp: 0.08 });

    lenis.on("scroll", ScrollTrigger.update);

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.destroy();
      gsap.ticker.remove(lenis.raf as any);
    };
  }, []);

  return (
    <main className="lp-landing">
      <ProgressiveBlurTop />
      <BackgroundFX />
      <Hero />
      <MarqueeBand />
      <FeatureBand />
      <Showcase />
      <HowItWorks />
      <CtaBanner />
      <Footer />
    </main>
  );
}

/* ── Progressive blur top ── */

function ProgressiveBlurTop() {
  return (
    <div className="lp-blurTop" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

/* ========================================================================
   Hero — GSAP timeline entrance
   (gsap + staggered-word-reveal skills)
   ======================================================================== */

function Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

      // eyebrow
      tl.fromTo(
        ".lp-eyebrow",
        { opacity: 0, y: 20, filter: "blur(8px)" },
        { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.8 },
        0.1
      );

      // title lines — masked reveal style
      tl.fromTo(
        ".lp-titleLine",
        { opacity: 0, y: 40, filter: "blur(6px)" },
        { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, stagger: 0.12 },
        0.2
      );

      // subtitle
      tl.fromTo(
        ".lp-heroText",
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.9 },
        0.6
      );

      // CTA buttons
      tl.fromTo(
        ".lp-heroActions",
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.8 },
        0.75
      );

      // stats
      tl.fromTo(
        ".lp-stats > div",
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.06 },
        0.9
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="lp-hero lp-heroSolo" aria-labelledby="lp-hero-title">
      <div className="lp-heroInner">
        <p className="lp-eyebrow">
          <span className="lp-pulseDot" aria-hidden="true" />
          README music badge
        </p>
        <h1 id="lp-hero-title" className="lp-heroTitle">
          <span className="lp-titleLine lp-titleLine-1">Liquid glass</span>
          <span className="lp-titleLine lp-titleLine-2">music cards</span>
          <span className="lp-titleLine lp-titleLine-3">for your profile.</span>
        </h1>
        <p className="lp-heroText">
          Paste a YouTube link. Get a polished, animated SVG badge that works
          inside a plain <code>&lt;img&gt;</code> tag. No JavaScript runtime,
          no playback, no friction.
        </p>
        <div className="lp-heroActions">
          <GlassButton href="/try" variant="primary" width={220} height={56} ariaLabel="Open the generator">
            <span>Generate yours</span>
            <ArrowIcon />
          </GlassButton>
          <GlassButton href="#showcase" variant="ghost" width={210} height={56} ariaLabel="See live examples">
            See examples
          </GlassButton>
        </div>

        <dl className="lp-stats" aria-label="Key facts">
          <div>
            <dt>Format</dt>
            <dd>SVG</dd>
          </div>
          <div>
            <dt>Render</dt>
            <dd>&lt; 1 s</dd>
          </div>
          <div>
            <dt>Size</dt>
            <dd>920 × 424</dd>
          </div>
          <div>
            <dt>Runtime</dt>
            <dd>Edge</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

/* ========================================================================
   Marquee band (marquee-loop skill)
   ======================================================================== */

function MarqueeBand() {
  const doubled = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
  return (
    <div className="lp-marquee" aria-hidden="true">
      <div className="lp-marqueeTrack">
        {doubled.map((item, i) => (
          <span key={`${item}-${i}`} className="lp-marqueeItem">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================
   Feature band — ScrollTrigger stagger
   (gsap + number-details skills)
   ======================================================================== */

function FeatureBand() {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // whole band entrance
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 40, filter: "blur(8px)" },
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ref.current,
            start: "top 82%",
            once: true,
          },
        }
      );

      // stagger cards
      gsap.fromTo(
        ".lp-featureCard",
        { opacity: 0, y: 28 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ref.current,
            start: "top 78%",
            once: true,
          },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} className="lp-featureBand" aria-label="Product highlights" style={{ opacity: 0 }}>
      <FeatureCard index="01" title="README safe">
        Served as <code>image/svg+xml</code>. Embed with a plain image tag — nothing else needed.
      </FeatureCard>
      <FeatureCard index="02" title="Auto metadata">
        Pulls title, artist, and cover art from the YouTube link you paste. Zero manual input.
      </FeatureCard>
      <FeatureCard index="03" title="Polished by default">
        Liquid glass card, animated visualizer, and tasteful typography — out of the box.
      </FeatureCard>
    </section>
  );
}

function FeatureCard({ index, title, children }: { index: string; title: string; children: React.ReactNode }) {
  return (
    <div className="lp-featureCard" style={{ opacity: 0 }}>
      <span className="lp-featureIndex">{index}</span>
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

/* ========================================================================
   Showcase — ScrollTrigger entrance + parallax glow
   (gsap-scrolltrigger-storytelling skill)
   ======================================================================== */

function Showcase() {
  const ref = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  const activeTrack = SHOWCASE_TRACKS[activeIndex];
  const playerSrc = useMemo(() => buildPlayerSvgUrl(activeTrack), [activeTrack]);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // header
      gsap.fromTo(
        ".lp-showcaseHeader",
        { opacity: 0, y: 30 },
        {
          opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
          scrollTrigger: { trigger: ref.current, start: "top 80%", once: true },
        }
      );

      // chips stagger
      gsap.fromTo(
        ".lp-chip",
        { opacity: 0, y: 16, scale: 0.95 },
        {
          opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.06, ease: "power3.out",
          scrollTrigger: { trigger: ".lp-trackChips", start: "top 85%", once: true },
        }
      );

      // stage
      gsap.fromTo(
        ".lp-showcaseStage",
        { opacity: 0, y: 40, filter: "blur(6px)" },
        {
          opacity: 1, y: 0, filter: "blur(0px)", duration: 1.1, ease: "power3.out",
          scrollTrigger: { trigger: ".lp-showcaseStage", start: "top 82%", once: true },
        }
      );

      // parallax on glow
      gsap.to(".lp-glow", {
        y: -40,
        ease: "none",
        scrollTrigger: {
          trigger: ".lp-showcasePreview",
          start: "top bottom",
          end: "bottom top",
          scrub: 1.2,
        },
      });
    }, ref);

    return () => ctx.revert();
  }, []);

  const absoluteUrl = origin ? new URL(playerSrc, origin).toString() : playerSrc;
  const snippet = `<img src="${absoluteUrl}" alt="Liquid glass music badge" width="920" />`;

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  const accentVars = { "--lp-accent": activeTrack.accent } as CSSProperties;

  return (
    <section ref={ref} id="showcase" className="lp-showcase" aria-labelledby="lp-showcase-title">
      <header className="lp-showcaseHeader" style={{ opacity: 0 }}>
        <p className="lp-eyebrow">Live preview</p>
        <h2 id="lp-showcase-title">Pick a track. Watch the badge rerender.</h2>
        <p className="lp-showcaseLede">
          Each chip swaps the actual <code>/player.svg</code> response — exactly what GitHub fetches.
        </p>
      </header>

      <div className="lp-trackChips" role="tablist" aria-label="Sample tracks">
        {SHOWCASE_TRACKS.map((track, index) => (
          <ChipButton
            key={track.id}
            track={track}
            active={index === activeIndex}
            onSelect={() => setActiveIndex(index)}
          />
        ))}
      </div>

      <div className="lp-showcaseStage" style={{ ...accentVars, opacity: 0 }}>
        <div className="lp-showcasePreview">
          <span className="lp-glow" aria-hidden="true" />
          <img
            key={activeTrack.id}
            src={playerSrc}
            alt={`Liquid glass music badge preview for ${activeTrack.title} by ${activeTrack.artist}`}
            width={920}
            height={424}
          />
        </div>

        <aside className="lp-snippet" aria-label="Embed snippet">
          <header>
            <span className="lp-snippetTag">Embed code</span>
            <GlassButton
              variant="ghost"
              width={96}
              height={38}
              onClick={copySnippet}
              ariaLabel="Copy embed snippet"
            >
              {copied ? "Copied!" : "Copy"}
            </GlassButton>
          </header>
          <pre tabIndex={0}>
            <code>{snippet}</code>
          </pre>
          <p className="lp-snippetHint">
            Paste into any <code>README.md</code> — GitHub renders the SVG inline.
          </p>
        </aside>
      </div>
    </section>
  );
}

function ChipButton({
  track,
  active,
  onSelect
}: {
  track: ShowcaseTrack;
  active: boolean;
  onSelect: () => void;
}) {
  const accentVars = { "--lp-accent": track.accent } as CSSProperties;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`lp-chip${active ? " is-active" : ""}`}
      style={{ ...accentVars, opacity: 0 }}
      onClick={onSelect}
    >
      <span className="lp-chipDot" aria-hidden="true" />
      <span className="lp-chipLabel">{track.label}</span>
      <span className="lp-chipMeta">
        {track.artist} · {track.title}
      </span>
    </button>
  );
}

/* ========================================================================
   How it works — ScrollTrigger stagger cards
   (gsap + masked-reveal skills)
   ======================================================================== */

function HowItWorks() {
  const ref = useRef<HTMLElement>(null);

  const steps = [
    {
      title: "Paste a YouTube link",
      body: "Any watch URL, Shorts link, youtu.be, or raw 11-character video ID."
    },
    {
      title: "Customize if you want",
      body: "Override the title or artist. Otherwise we pull oEmbed data and the thumbnail automatically."
    },
    {
      title: "Embed in your README",
      body: "Copy the img tag. GitHub fetches the SVG on every page load — your profile renders it instantly."
    }
  ];

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // header masked reveal
      gsap.fromTo(
        ".lp-stepsHeader",
        { opacity: 0, y: 30 },
        {
          opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
          scrollTrigger: { trigger: ref.current, start: "top 80%", once: true },
        }
      );

      // step cards stagger with scale
      gsap.fromTo(
        ".lp-step",
        { opacity: 0, y: 36, scale: 0.96, filter: "blur(4px)" },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.85,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: { trigger: ".lp-stepsGrid", start: "top 82%", once: true },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} className="lp-steps" aria-labelledby="lp-steps-title">
      <header className="lp-stepsHeader" style={{ opacity: 0 }}>
        <p className="lp-eyebrow">How it works</p>
        <h2 id="lp-steps-title">Three steps to a polished badge.</h2>
      </header>
      <ol className="lp-stepsGrid">
        {steps.map((step, index) => (
          <li key={step.title} className="lp-step" style={{ "--lp-step-index": index, opacity: 0 } as CSSProperties}>
            <span className="lp-stepNumber">Step {String(index + 1).padStart(2, "0")}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ========================================================================
   CTA banner — ScrollTrigger entrance
   ======================================================================== */

function CtaBanner() {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 40, scale: 0.97, filter: "blur(6px)" },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: "blur(0px)",
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: ref.current, start: "top 82%", once: true },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} className="lp-ctaBanner" aria-labelledby="lp-cta-title" style={{ opacity: 0 }}>
      <h2 id="lp-cta-title">Ship your badge in under a minute.</h2>
      <p>Paste a link, copy the snippet, push to your README.</p>
      <GlassButton href="/try" variant="primary" width={240} height={58} ariaLabel="Open the generator">
        <span>Open the generator</span>
        <ArrowIcon />
      </GlassButton>
    </section>
  );
}

/* ── Footer ── */

function Footer() {
  return (
    <footer className="lp-footer">
      <p>
        Built with Next.js · <a href="/player.svg">View default SVG</a> ·{" "}
        <a href="/api/metadata?url=https%3A%2F%2Fyoutu.be%2F1JS5Td0MeNE">Inspect metadata</a>
      </p>
    </footer>
  );
}

/* ── Arrow icon ── */

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3 8h9M8 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
