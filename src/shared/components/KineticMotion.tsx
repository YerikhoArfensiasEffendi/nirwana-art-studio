"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/* ============================================================================
   1. SPLIT TEXT (STAGGERED WORD MASKED REVEAL)
   Splits a headline by words; each word glides cleanly out of an invisible
   baseline clip mask sequentially with spring-damped deceleration.
   ============================================================================ */
interface SplitRevealTextProps {
  readonly text: string;
  readonly as?: "h1" | "h2" | "h3" | "p";
  readonly className?: string;
  readonly staggerMs?: number;
  readonly immediate?: boolean;
}

export function SplitRevealText({
  text,
  as: Tag = "h2",
  className = "",
  staggerMs = 55,
  immediate = false
}: SplitRevealTextProps) {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const [revealed, setRevealed] = useState(immediate);

  useEffect(() => {
    if (immediate) {
      setRevealed(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  const words = text.split(/\s+/).filter(Boolean);

  return (
    <Tag
      ref={ref as never}
      aria-label={text}
      data-no-scroll-reveal="true"
      className={className}
    >
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          aria-hidden="true"
          className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em] mr-[0.26em] last:mr-0"
        >
          <span
            className="inline-block transition-[transform,opacity] duration-[780ms]"
            style={{
              transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
              transitionDelay: revealed ? `${Math.min(idx * staggerMs, 480)}ms` : "0ms",
              transform: revealed ? "translate3d(0, 0%, 0)" : "translate3d(0, 112%, 0)",
              opacity: revealed ? 1 : 0,
              backfaceVisibility: "hidden"
            }}
          >
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
}

/* ============================================================================
   2. SCRAMBLE / SIGNAL-DECODE TEXT (Subtle Kinetic Eyebrow Decode)
   Decodes characters cleanly into the target phrase on viewport entry and on hover.
   ============================================================================ */
const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

interface ScrambleTextProps {
  readonly text: string;
  readonly className?: string;
}

export function ScrambleText({ text, className = "" }: ScrambleTextProps) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [displayText, setDisplayText] = useState(text);
  const rafRef = useRef<number>(0);

  const runDecode = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplayText(text);
      return;
    }

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

    const start = performance.now();
    const duration = Math.min(720, Math.max(420, text.length * 24));

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const lockedCount = Math.floor(progress * text.length);

      let next = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i] ?? "";
        if (ch === " " || ch === "&" || ch === "•" || ch === "–" || ch === "-") {
          next += ch;
        } else if (i < lockedCount) {
          next += ch;
        } else {
          const seed = Math.floor((now * 0.04 + i * 7) % SCRAMBLE_GLYPHS.length);
          next += SCRAMBLE_GLYPHS[seed] ?? ch;
        }
      }

      setDisplayText(next);
      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        setDisplayText(text);
        rafRef.current = 0;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          runDecode();
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <p
      ref={ref}
      aria-label={text}
      data-no-scroll-reveal="true"
      onMouseEnter={runDecode}
      className={`cursor-default ${className}`}
    >
      <span aria-hidden="true">{displayText}</span>
    </p>
  );
}

/* ============================================================================
   3. TYPEWRITER EFFECT (Sequential Cultural Motto with Blinking Gold Caret)
   ============================================================================ */
interface TypewriterMottoProps {
  readonly phrases: readonly string[];
  readonly className?: string;
}

export function TypewriterMotto({ phrases, className = "" }: TypewriterMottoProps) {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charCount, setCharCount] = useState(phrases[0]?.length ?? 0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (phrases.length === 0) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setCharCount(phrases[0]?.length ?? 0);
      return;
    }

    const currentPhrase = phrases[phraseIdx] ?? "";
    let delay = deleting ? 26 : 48;

    if (!deleting && charCount === currentPhrase.length) {
      delay = 2800;
    } else if (deleting && charCount === 0) {
      delay = 340;
    }

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (charCount < currentPhrase.length) {
          setCharCount((c) => c + 1);
        } else {
          setDeleting(true);
        }
      } else {
        if (charCount > 0) {
          setCharCount((c) => c - 1);
        } else {
          setDeleting(false);
          setPhraseIdx((idx) => (idx + 1) % phrases.length);
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charCount, deleting, phraseIdx, phrases]);

  const activeText = (phrases[phraseIdx] ?? "").slice(0, charCount);

  return (
    <p
      data-no-scroll-reveal="true"
      aria-live="off"
      className={`inline-flex items-center min-h-[1.6em] ${className}`}
    >
      <span>{activeText}</span>
      <span
        aria-hidden="true"
        className="typewriter-caret ml-1 inline-block w-[2px] h-[1.05em] bg-[#F5C542] align-middle"
      />
    </p>
  );
}

/* ============================================================================
   4. KINETIC MARQUEE RIBBON (Seamless Infinite Scroll + Outline Stroke Accent)
   ============================================================================ */
interface CulturalMarqueeProps {
  readonly items: readonly string[];
}

export function CulturalMarquee({ items }: CulturalMarqueeProps) {
  const renderTrack = (duplicate: boolean) => (
    <div
      aria-hidden={duplicate}
      className="flex items-center shrink-0 gap-8 sm:gap-12 pr-8 sm:pr-12"
    >
      {items.map((item, idx) => {
        const isOutline = idx % 2 === 1;
        return (
          <div key={`${item}-${idx}`} className="flex items-center gap-8 sm:gap-12 shrink-0">
            <span
              className={`text-sm sm:text-base lg:text-lg font-extrabold tracking-[0.16em] uppercase whitespace-nowrap transition-colors duration-300 ${
                isOutline
                  ? "text-stroke-crimson hover:text-[#960E23]"
                  : "text-[#0B3B66]"
              }`}
            >
              {item}
            </span>
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] shrink-0"
            />
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      aria-label="Semboyan dan Pilar Nirwana Art Studio Wonosobo"
      className="w-full overflow-hidden bg-slate-50/90 border-y border-slate-200/80 py-4 select-none group/marquee"
    >
      <div className="kinetic-marquee-track flex w-max group-hover/marquee:[animation-play-state:paused]">
        {renderTrack(false)}
        {renderTrack(true)}
      </div>
    </div>
  );
}

/* ============================================================================
   5. TEXT STROKE / OUTLINE FILL (Scroll-Scrubbed Color Fill Typography)
   Starts as crisp outline stroke and fills smoothly with solid color as the
   user scrolls through the section.
   ============================================================================ */
interface StrokeFillHeadingProps {
  readonly text: string;
  readonly className?: string;
  readonly fillColor?: string;
  readonly strokeColor?: string;
}

export function StrokeFillHeading({
  text,
  className = "",
  fillColor = "#FFFFFF",
  strokeColor = "rgba(255, 255, 255, 0.42)"
}: StrokeFillHeadingProps) {
  const ref = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      el.style.setProperty("--fill", "100%");
      return;
    }

    // Written straight to a CSS variable (no React re-render per scroll frame),
    // and the scroll listener only lives while the heading is near the viewport.
    let rafId = 0;
    let lastValue = -1;
    let listening = false;

    const update = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const raw = (vh * 0.94 - rect.top) / (vh * 0.5);
      const value = Math.round(Math.max(12, Math.min(100, raw * 100)));
      if (value !== lastValue) {
        lastValue = value;
        el.style.setProperty("--fill", `${value}%`);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    const startListening = () => {
      if (listening) return;
      listening = true;
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule, { passive: true });
      schedule();
    };

    const stopListening = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      schedule();
    };

    update();
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) startListening();
        else stopListening();
      },
      { rootMargin: "120px 0px 120px 0px" }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const style = {
    "--fill": "100%",
    WebkitTextStroke: `1.25px ${strokeColor}`,
    color: "transparent",
    backgroundImage: `linear-gradient(90deg, ${fillColor} 0%, ${fillColor} var(--fill), transparent var(--fill), transparent 100%)`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text"
  } as CSSProperties;

  return (
    <h2
      ref={ref}
      data-no-scroll-reveal="true"
      className={className}
      style={style}
    >
      {text}
    </h2>
  );
}

/* ============================================================================
   6. MORPHING LIQUID BLOB (Organic Cultural Ambient Aura)
   ============================================================================ */
interface MorphingBlobProps {
  readonly className?: string;
  readonly color?: string;
}

export function MorphingBlob({
  className = "",
  color = "rgba(212, 175, 55, 0.16)"
}: MorphingBlobProps) {
  return (
    <div
      aria-hidden="true"
      className={`nirwana-morph-blob pointer-events-none select-none ${className}`}
      style={{ "--blob-color": color } as CSSProperties}
    />
  );
}

/* ============================================================================
   7. SCROLL-TRIGGERED VECTOR SCRUBBING (Nirwana Gunungan & Tari Ribbon)
   Scrubs SVG stroke-dashoffset & ornamental petals smoothly 1:1 with scroll!
   ============================================================================ */
export function ScrollScrubGunungan({ className = "" }: { readonly className?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setProgress(1);
      return;
    }

    let current = 0;
    let target = 0;
    let rafId = 0;

    const tick = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      // Hidden below lg (display: none): skip work entirely
      if (rect.width === 0 && rect.height === 0) return;
      const vh = window.innerHeight || 900;
      const raw = (vh * 0.92 - rect.top) / (vh * 0.65);
      target = Math.max(0, Math.min(1, raw));

      current += (target - current) * 0.14;
      if (Math.abs(target - current) > 0.004) {
        setProgress(current);
        rafId = window.requestAnimationFrame(tick);
      } else {
        current = target;
        setProgress(current);
      }
    };

    const wake = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    let listening = false;
    const startListening = () => {
      if (listening) return;
      listening = true;
      window.addEventListener("scroll", wake, { passive: true });
      window.addEventListener("resize", wake, { passive: true });
      wake();
    };
    const stopListening = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };

    wake();
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) startListening();
        else stopListening();
      },
      { rootMargin: "160px 0px 160px 0px" }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const outerLen = 520;
  const innerLen = 360;
  const sashLen = 280;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        viewBox="0 0 220 220"
        fill="none"
        className="w-full h-full overflow-visible"
        style={{
          transform: `scale(${(0.92 + progress * 0.08).toFixed(3)}) rotate(${((1 - progress) * -6).toFixed(2)}deg)`
        }}
      >
        {/* Outer Gunungan Silhouette — scrubbed with scroll */}
        <path
          d="M110 14 C146 62 184 108 188 156 C190 184 166 202 110 202 C54 202 30 184 32 156 C36 108 74 62 110 14 Z"
          stroke="#F5C542"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray={outerLen}
          strokeDashoffset={(outerLen * (1 - progress)).toFixed(1)}
          opacity={0.35 + progress * 0.55}
        />

        {/* Inner Heritage Lotus Spine */}
        <path
          d="M110 38 C134 74 156 112 158 150 C159 172 142 184 110 184 C78 184 61 172 62 150 C64 112 86 74 110 38 Z"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeDasharray={innerLen}
          strokeDashoffset={(innerLen * (1 - Math.min(1, progress * 1.15))).toFixed(1)}
          opacity={0.22 + progress * 0.45}
        />

        {/* Flowing Dance Sash Arcs (Crimson + Gold) */}
        <path
          d="M42 146 Q110 88 178 146"
          stroke="#F5C542"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray={sashLen}
          strokeDashoffset={(sashLen * (1 - Math.max(0, (progress - 0.15) / 0.85))).toFixed(1)}
          opacity={0.75}
        />
        <path
          d="M54 164 Q110 120 166 164"
          stroke="#E53E54"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray={sashLen}
          strokeDashoffset={(sashLen * (1 - Math.max(0, (progress - 0.25) / 0.75))).toFixed(1)}
          opacity={0.85}
        />

        {/* Center Axis & Crown Dot */}
        <line
          x1="110"
          y1="38"
          x2="110"
          y2="184"
          stroke="#F5C542"
          strokeWidth="1"
          strokeDasharray="150"
          strokeDashoffset={(150 * (1 - progress)).toFixed(1)}
          opacity={0.5}
        />
        <circle
          cx="110"
          cy="112"
          r={(3 + progress * 5).toFixed(2)}
          fill="#F5C542"
          opacity={0.25 + progress * 0.7}
        />
      </svg>
    </div>
  );
}
