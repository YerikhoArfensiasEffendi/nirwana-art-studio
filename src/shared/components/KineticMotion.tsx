"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const CENTER_REVEAL_ROOT_MARGIN = "0px 0px -22% 0px";
const REVEAL_PAUSE_MS = 250;

/* ============================================================================
   1. SPLIT TEXT (STAGGERED WORD MASKED REVEAL)
   Triggers when comfortably in the middle viewing band + 250ms beat.
   Pure GPU opacity + translate3d, zero per-word permanent will-change.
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
  staggerMs = 50,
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

    let timer = 0;
    const trigger = () => {
      if (timer) return;
      timer = window.setTimeout(() => {
        setRevealed(true);
      }, REVEAL_PAUSE_MS);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          trigger();
        }
      },
      { threshold: 0.1, rootMargin: CENTER_REVEAL_ROOT_MARGIN }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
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
            className="inline-block transition-[transform,opacity] duration-[720ms]"
            style={{
              transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
              transitionDelay: revealed ? `${Math.min(idx * staggerMs, 380)}ms` : "0ms",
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
   2. SCRAMBLE / SIGNAL-DECODE TEXT (Zero-React-Re-render Direct DOM Decode)
   Decodes characters directly on textContent at ~28fps (zero React reconciles)
   after the element enters the middle viewing band + 250ms beat.
   ============================================================================ */
const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

interface ScrambleTextProps {
  readonly text: string;
  readonly className?: string;
}

export function ScrambleText({ text, className = "" }: ScrambleTextProps) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const textNodeRef = useRef<HTMLSpanElement | null>(null);
  const rafRef = useRef<number>(0);

  const runDecode = () => {
    const targetSpan = textNodeRef.current;
    if (!targetSpan) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      targetSpan.textContent = text;
      return;
    }

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

    const start = performance.now();
    const duration = Math.min(640, Math.max(380, text.length * 22));
    let lastStep = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      if (progress < 1 && now - lastStep < 36) {
        rafRef.current = window.requestAnimationFrame(tick);
        return;
      }
      lastStep = now;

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

      targetSpan.textContent = next;
      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        targetSpan.textContent = text;
        rafRef.current = 0;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let timer = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          timer = window.setTimeout(runDecode, REVEAL_PAUSE_MS);
        }
      },
      { threshold: 0.15, rootMargin: CENTER_REVEAL_ROOT_MARGIN }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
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
      style={{ contain: "layout style" }}
      className={`cursor-default ${className}`}
    >
      <span ref={textNodeRef} aria-hidden="true">
        {text}
      </span>
    </p>
  );
}

/* ============================================================================
   3. TYPEWRITER EFFECT (Viewport-Gated, Zero React Re-renders)
   Mutates textContent directly and pauses completely when off-screen so it
   never triggers background layout recalculations during scroll.
   ============================================================================ */
interface TypewriterMottoProps {
  readonly phrases: readonly string[];
  readonly className?: string;
}

export function TypewriterMotto({ phrases, className = "" }: TypewriterMottoProps) {
  const containerRef = useRef<HTMLParagraphElement | null>(null);
  const textSpanRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    const textSpan = textSpanRef.current;
    if (!el || !textSpan || phrases.length === 0) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      textSpan.textContent = phrases[0] ?? "";
      return;
    }

    let phraseIdx = 0;
    let charCount = phrases[0]?.length ?? 0;
    let deleting = false;
    let timer = 0;
    let inView = false;

    const scheduleStep = (delayMs: number) => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(step, delayMs);
    };

    const step = () => {
      timer = 0;
      if (!inView) return;

      const currentPhrase = phrases[phraseIdx] ?? "";
      if (!deleting) {
        if (charCount < currentPhrase.length) {
          charCount += 1;
          textSpan.textContent = currentPhrase.slice(0, charCount);
          scheduleStep(charCount === currentPhrase.length ? 2800 : 54);
        } else {
          deleting = true;
          scheduleStep(34);
        }
      } else {
        if (charCount > 0) {
          charCount -= 1;
          textSpan.textContent = currentPhrase.slice(0, charCount);
          scheduleStep(charCount === 0 ? 360 : 32);
        } else {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          scheduleStep(54);
        }
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !inView) {
          inView = true;
          scheduleStep(450);
        } else if (!visible && inView) {
          inView = false;
          if (timer) {
            window.clearTimeout(timer);
            timer = 0;
          }
        }
      },
      { rootMargin: "60px 0px 60px 0px" }
    );

    observer.observe(el);
    return () => {
      inView = false;
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [phrases]);

  return (
    <p
      ref={containerRef}
      data-no-scroll-reveal="true"
      data-ambient-motion=""
      aria-live="off"
      style={{ contain: "layout style" }}
      className={`block min-h-[1.6em] ${className}`}
    >
      <span ref={textSpanRef}>{phrases[0] ?? ""}</span>
      <span
        aria-hidden="true"
        className="typewriter-caret ml-1 inline-block w-[2px] h-[1.05em] bg-[#F5C542] align-middle"
      />
    </p>
  );
}

/* ============================================================================
   4. KINETIC MARQUEE RIBBON (Auto-Pauses Off-Screen via data-ambient-motion)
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
      data-ambient-motion=""
      aria-label="Semboyan dan Pilar Nirwana Art Studio Wonosobo"
      style={{ contain: "layout paint" }}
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
   5. TEXT STROKE / OUTLINE FILL (GPU-Composited clip-path Reveal)
   Uses a solid overlay span clipped with clip-path: inset(...) instead of
   mutating background-image gradients, avoiding software text repaint every frame.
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
  const fillLayerRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    const fillLayer = fillLayerRef.current;
    if (!el || !fillLayer) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      fillLayer.style.clipPath = "inset(0 0% 0 0)";
      return;
    }

    let rafId = 0;
    let lastRight = -1;
    let listening = false;

    const update = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Starts filling once comfortably inside the viewing area (vh * 0.80 -> vh * 0.34)
      const raw = (vh * 0.8 - rect.top) / (vh * 0.46);
      const pct = Math.round(Math.max(12, Math.min(100, raw * 100)));
      const rightInset = 100 - pct;
      if (rightInset !== lastRight) {
        lastRight = rightInset;
        fillLayer.style.clipPath = `inset(0 ${rightInset}% 0 0)`;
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
    };

    update();
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) startListening();
        else stopListening();
      },
      { rootMargin: "100px 0px 100px 0px" }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <h2 ref={ref} data-no-scroll-reveal="true" className={`relative ${className}`}>
      <span
        style={{
          WebkitTextStroke: `1.25px ${strokeColor}`,
          color: "transparent"
        }}
      >
        {text}
      </span>
      <span
        ref={fillLayerRef}
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0"
        style={{
          color: fillColor,
          clipPath: "inset(0 88% 0 0)"
        }}
      >
        {text}
      </span>
    </h2>
  );
}

/* ============================================================================
   6. MORPHING LIQUID BLOB (Auto-Pauses Off-Screen, Zero Filter)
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
      data-ambient-motion=""
      className={`nirwana-morph-blob pointer-events-none select-none ${className}`}
      style={{ "--blob-color": color } as CSSProperties}
    />
  );
}

/* ============================================================================
   7. SCROLL-TRIGGERED VECTOR SCRUBBING (Direct SVG Ref Mutation — Zero Re-renders)
   Mutates strokeDashoffset & transform directly in rAF without React setState.
   ============================================================================ */
export function ScrollScrubGunungan({ className = "" }: { readonly className?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const outerRef = useRef<SVGPathElement | null>(null);
  const innerRef = useRef<SVGPathElement | null>(null);
  const sash1Ref = useRef<SVGPathElement | null>(null);
  const sash2Ref = useRef<SVGPathElement | null>(null);
  const axisRef = useRef<SVGLineElement | null>(null);
  const dotRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const applyProgress = (p: number) => {
      if (svgRef.current) {
        svgRef.current.style.transform = `scale(${(0.92 + p * 0.08).toFixed(3)}) rotate(${((1 - p) * -6).toFixed(2)}deg)`;
      }
      if (outerRef.current) {
        outerRef.current.style.strokeDashoffset = (520 * (1 - p)).toFixed(1);
        outerRef.current.style.opacity = (0.35 + p * 0.55).toFixed(2);
      }
      if (innerRef.current) {
        innerRef.current.style.strokeDashoffset = (360 * (1 - Math.min(1, p * 1.15))).toFixed(1);
        innerRef.current.style.opacity = (0.22 + p * 0.45).toFixed(2);
      }
      if (sash1Ref.current) {
        sash1Ref.current.style.strokeDashoffset = (
          280 *
          (1 - Math.max(0, (p - 0.15) / 0.85))
        ).toFixed(1);
      }
      if (sash2Ref.current) {
        sash2Ref.current.style.strokeDashoffset = (
          280 *
          (1 - Math.max(0, (p - 0.25) / 0.75))
        ).toFixed(1);
      }
      if (axisRef.current) {
        axisRef.current.style.strokeDashoffset = (150 * (1 - p)).toFixed(1);
      }
      if (dotRef.current) {
        dotRef.current.setAttribute("r", (3 + p * 5).toFixed(2));
        dotRef.current.style.opacity = (0.25 + p * 0.7).toFixed(2);
      }
    };

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      applyProgress(1);
      return;
    }

    let current = 0;
    let target = 0;
    let rafId = 0;

    const tick = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const vh = window.innerHeight || 900;
      const raw = (vh * 0.82 - rect.top) / (vh * 0.56);
      target = Math.max(0, Math.min(1, raw));

      current += (target - current) * 0.18;
      if (Math.abs(target - current) > 0.006) {
        applyProgress(current);
        rafId = window.requestAnimationFrame(tick);
      } else {
        current = target;
        applyProgress(current);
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

    applyProgress(0);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) startListening();
        else stopListening();
      },
      { rootMargin: "140px 0px 140px 0px" }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 220 220"
        fill="none"
        className="w-full h-full overflow-visible"
      >
        <path
          ref={outerRef}
          d="M110 14 C146 62 184 108 188 156 C190 184 166 202 110 202 C54 202 30 184 32 156 C36 108 74 62 110 14 Z"
          stroke="#F5C542"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray={520}
          strokeDashoffset={520}
          opacity={0.35}
        />
        <path
          ref={innerRef}
          d="M110 38 C134 74 156 112 158 150 C159 172 142 184 110 184 C78 184 61 172 62 150 C64 112 86 74 110 38 Z"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeDasharray={360}
          strokeDashoffset={360}
          opacity={0.22}
        />
        <path
          ref={sash1Ref}
          d="M42 146 Q110 88 178 146"
          stroke="#F5C542"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray={280}
          strokeDashoffset={280}
          opacity={0.75}
        />
        <path
          ref={sash2Ref}
          d="M54 164 Q110 120 166 164"
          stroke="#E53E54"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray={280}
          strokeDashoffset={280}
          opacity={0.85}
        />
        <line
          ref={axisRef}
          x1="110"
          y1="38"
          x2="110"
          y2="184"
          stroke="#F5C542"
          strokeWidth="1"
          strokeDasharray="150"
          strokeDashoffset={150}
          opacity={0.5}
        />
        <circle ref={dotRef} cx="110" cy="112" r="3" fill="#F5C542" opacity={0.25} />
      </svg>
    </div>
  );
}
