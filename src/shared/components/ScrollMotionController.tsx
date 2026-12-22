"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type MotionTier = "light" | "text" | "action" | "asset";

const MAIN_REVEAL_SELECTOR = [
  "main section nav[aria-label='Breadcrumb']",
  "main section h1",
  "main section h2",
  "main section h3",
  "main section h4",
  "main section p",
  "main section li",
  "main section blockquote",
  "main section figcaption",
  "main section a.rounded-full",
  "main section button.rounded-full:not([role='tab'])",
  "main section button[type='submit']",
  "main section [role='tablist']",
  "main section a[class*='hover:underline']",
  "main section article",
  "main section figure",
  "main section table",
  "main section dl > div",
  "main section form",
  "main section [data-reveal]"
].join(", ");

const FOOTER_REVEAL_SELECTOR = [
  "footer h2",
  "footer h3",
  "footer p",
  "footer li",
  "footer [data-reveal]"
].join(", ");

const CONTAINER_ANCESTOR_SELECTOR = "article, figure, dl > div, [data-reveal], form, table";
const INLINE_ANCESTOR_SELECTOR = "p, li, h1, h2, h3, h4, nav";
const TEXT_CHILD_TAGS = new Set(["H1", "H2", "H3", "H4", "P", "LI", "BLOCKQUOTE", "FIGCAPTION"]);
const INTERACTIVE_CHILD_TAGS = new Set(["A", "BUTTON"]);

// 250ms breathing beat after entering the middle viewport band so animations feel
// intentional and arrive right as the eye focuses on the section, not prematurely.
const SCROLL_BASE_DELAY_MS = 250;
const FOOTER_BASE_DELAY_MS = 180;
const INITIAL_BASE_DELAY_MS = 80;

function classifyMotionTier(el: HTMLElement): MotionTier {
  const explicit = el.dataset.reveal;
  if (explicit === "asset" || explicit === "left" || explicit === "right") {
    return "asset";
  }

  const tag = el.tagName;
  if (tag === "ARTICLE" || tag === "FIGURE" || tag === "TABLE" || tag === "FORM") {
    return "asset";
  }
  if (el.matches("dl > div")) {
    return "asset";
  }
  if (
    tag === "NAV" ||
    (tag === "P" &&
      (el.className.includes("uppercase") || el.className.includes("tracking-[0.")))
  ) {
    return "light";
  }
  if (tag === "BUTTON" || tag === "A" || el.getAttribute("role") === "tablist") {
    return "action";
  }
  if (el.querySelector("img, video, iframe")) {
    return "asset";
  }
  return "text";
}

function getTierDurationMs(tier: MotionTier): number {
  switch (tier) {
    case "light":
      return 560;
    case "action":
      return 680;
    case "asset":
      return 900;
    default:
      return 760;
  }
}

function getReadingOrderPriority(el: HTMLElement): number {
  const tier = classifyMotionTier(el);
  if (tier === "light") return 0;
  if (el.tagName === "H1" || el.tagName === "H2") return 1;
  if (el.tagName === "P" || el.tagName === "H3" || el.tagName === "H4") return 2;
  if (tier === "action") return 3;
  return 4;
}

export function ScrollMotionController() {
  const pathname = usePathname();
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // 1. Zero-Reflow Scroll Progress Bar + Desktop-Only Cached-Offset Parallax
  // Zero getBoundingClientRect or scrollHeight reads inside scroll frames!
  useEffect(() => {
    const bar = progressBarRef.current;
    if (!bar) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const enableParallax =
      !prefersReducedMotion &&
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches;

    interface ParallaxItem {
      el: HTMLElement;
      frame: HTMLElement;
      strength: number;
      docTop: number;
      height: number;
      lastWritten: string;
    }

    const parallaxNodes: ParallaxItem[] = enableParallax
      ? Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]")).map((el) => {
          el.style.transition = "none";
          return {
            el,
            frame: el.parentElement ?? el,
            strength: Math.min(10, Number(el.dataset.parallax) || 10),
            docTop: 0,
            height: 0,
            lastWritten: ""
          };
        })
      : [];

    let maxScroll = 0;
    let vh = window.innerHeight || 900;
    let rafId = 0;
    let lastRatioStr = "";

    const measureLayout = () => {
      vh = window.innerHeight || 900;
      maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      const scrollY = window.scrollY;
      for (const item of parallaxNodes) {
        const rect = item.frame.getBoundingClientRect();
        item.docTop = rect.top + scrollY;
        item.height = rect.height;
      }
    };

    const paintFrame = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
      const ratioStr = ratio.toFixed(4);
      if (ratioStr !== lastRatioStr) {
        lastRatioStr = ratioStr;
        bar.style.transform = `scaleX(${ratioStr})`;
      }

      if (parallaxNodes.length > 0) {
        for (const item of parallaxNodes) {
          const topInView = item.docTop - scrollY;
          if (topInView + item.height < -80 || topInView > vh + 80) continue;
          const centerOffset = (topInView + item.height * 0.5 - vh * 0.5) / vh;
          const y = Math.max(
            -item.strength,
            Math.min(item.strength, centerOffset * item.strength * -1.2)
          );
          const next = `translate3d(0, ${y.toFixed(1)}px, 0) scale(1.06)`;
          if (next !== item.lastWritten) {
            item.lastWritten = next;
            item.el.style.transform = next;
          }
        }
      }
    };

    const scheduleFrame = () => {
      if (!rafId) rafId = window.requestAnimationFrame(paintFrame);
    };

    const handleResize = () => {
      measureLayout();
      scheduleFrame();
    };

    measureLayout();
    scheduleFrame();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            measureLayout();
            scheduleFrame();
          })
        : null;
    resizeObserver?.observe(document.body);

    window.addEventListener("scroll", scheduleFrame, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", scheduleFrame);
      window.removeEventListener("resize", handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
      for (const item of parallaxNodes) {
        item.el.style.transform = "";
        item.el.style.transition = "";
      }
    };
  }, [pathname]);

  // 1A. Pause all decorative/infinite ambient CSS animations whenever off-screen
  useEffect(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-ambient-motion]:not([data-ambient-motion='self'])")
    );
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
          target.dataset.inView = entry.isIntersecting ? "true" : "false";
        }
      },
      { rootMargin: "80px 0px 80px 0px", threshold: 0 }
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  // 1B. Delegated 3D Perspective Tilt + Cursor Glare ([data-tilt]) & Magnetic Pull ([data-magnetic])
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarsePointer =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches;

    if (prefersReducedMotion || isCoarsePointer) return;

    let activeTilt: HTMLElement | null = null;
    let activeMagnetic: HTMLElement | null = null;
    const rectCache = new WeakMap<HTMLElement, DOMRect>();
    const getRect = (el: HTMLElement) => {
      let rect = rectCache.get(el);
      if (!rect) {
        rect = el.getBoundingClientRect();
        rectCache.set(el, rect);
      }
      return rect;
    };
    let pendingEvent: PointerEvent | null = null;
    let pointerRaf = 0;

    const resetTilt = (el: HTMLElement | null) => {
      if (!el) return;
      rectCache.delete(el);
      el.style.setProperty("--glare-opacity", "0");
      el.style.transition = "transform 460ms cubic-bezier(0.16, 1, 0.3, 1)";
      el.style.transform = "";
    };

    const resetMagnetic = (el: HTMLElement | null) => {
      if (!el) return;
      rectCache.delete(el);
      el.style.transition = "transform 460ms cubic-bezier(0.34, 1.56, 0.64, 1)";
      el.style.transform = "";
    };

    const processPointer = () => {
      pointerRaf = 0;
      const e = pendingEvent;
      pendingEvent = null;
      if (!e) return;
      const target = e.target as HTMLElement | null;

      const tiltEl = target?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (activeTilt && activeTilt !== tiltEl) {
        resetTilt(activeTilt);
        activeTilt = null;
      }
      if (
        tiltEl &&
        tiltEl.dataset.scrollReveal !== "hidden" &&
        tiltEl.dataset.scrollReveal !== "visible"
      ) {
        activeTilt = tiltEl;
        const maxDeg = Number(tiltEl.dataset.tilt) || 4;
        const rect = getRect(tiltEl);
        if (rect.width > 0 && rect.height > 0) {
          const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
          const rotY = (px - 0.5) * maxDeg * 2;
          const rotX = (0.5 - py) * maxDeg * 2;
          tiltEl.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
          tiltEl.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
          tiltEl.style.setProperty("--glare-opacity", "1");
          tiltEl.style.transition = "transform 150ms cubic-bezier(0.22, 1, 0.36, 1)";
          tiltEl.style.transform = `perspective(920px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -4px, 0)`;
        }
      }

      const magEl = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (activeMagnetic && activeMagnetic !== magEl) {
        resetMagnetic(activeMagnetic);
        activeMagnetic = null;
      }
      if (
        magEl &&
        magEl.dataset.scrollReveal !== "hidden" &&
        magEl.dataset.scrollReveal !== "visible"
      ) {
        activeMagnetic = magEl;
        const strength = Number(magEl.dataset.magnetic) || 5;
        const rect = getRect(magEl);
        if (rect.width > 0 && rect.height > 0) {
          const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          const tx = Math.max(-strength, Math.min(strength, dx * strength));
          const ty = Math.max(-strength, Math.min(strength, dy * strength));
          magEl.style.transition = "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)";
          magEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pendingEvent = e;
      if (!pointerRaf) pointerRaf = window.requestAnimationFrame(processPointer);
    };

    const invalidateRects = () => {
      if (activeTilt) rectCache.delete(activeTilt);
      if (activeMagnetic) rectCache.delete(activeMagnetic);
    };

    const onWindowLeave = () => {
      resetTilt(activeTilt);
      resetMagnetic(activeMagnetic);
      activeTilt = null;
      activeMagnetic = null;
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onWindowLeave, { passive: true });
    window.addEventListener("scroll", invalidateRects, { passive: true });
    window.addEventListener("resize", invalidateRects, { passive: true });

    return () => {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onWindowLeave);
      window.removeEventListener("scroll", invalidateRects);
      window.removeEventListener("resize", invalidateRects);
      if (pointerRaf) window.cancelAnimationFrame(pointerRaf);
      resetTilt(activeTilt);
      resetMagnetic(activeMagnetic);
    };
  }, [pathname]);

  // 2. Center-Viewport Sequential Reveal (+ 250ms Beat) with Mass-Tiered Physics
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) return;

    let mainObserver: IntersectionObserver | null = null;
    let footerObserver: IntersectionObserver | null = null;
    let rafRevealId = 0;
    let initTimer = 0;
    let splashFallbackTimer = 0;
    const settleTimers: number[] = [];
    let onSplashExit: (() => void) | null = null;
    let onScrollSafety: (() => void) | null = null;
    let sweepTimer = 0;

    const revealElement = (el: HTMLElement, delayMs: number) => {
      if (el.dataset.scrollReveal === "visible" || el.dataset.scrollReveal === "settled") return;

      const tier = (el.dataset.motionTier as MotionTier | undefined) ?? classifyMotionTier(el);
      el.dataset.motionTier = tier;
      el.style.transitionDelay = `${delayMs}ms`;
      el.dataset.scrollReveal = "visible";

      const durationMs = getTierDurationMs(tier);
      const settleId = window.setTimeout(() => {
        if (el.dataset.scrollReveal === "visible") {
          el.dataset.scrollReveal = "settled";
          el.style.transitionDelay = "";
        }
      }, durationMs + delayMs + 60);
      settleTimers.push(settleId);
    };

    const revealOrderedBatch = (
      elements: HTMLElement[],
      baseDelayMs: number,
      stepMs: number,
      maxStaggerMs: number,
      knownRects?: Map<HTMLElement, DOMRectReadOnly>
    ) => {
      const measured = elements.map((el) => ({
        el,
        rect: knownRects?.get(el) ?? el.getBoundingClientRect(),
        prio: getReadingOrderPriority(el)
      }));
      measured.sort((a, b) => {
        const ra = a.rect;
        const rb = b.rect;
        if (Math.abs(ra.top - rb.top) <= 32) {
          const prioDiff = a.prio - b.prio;
          if (prioDiff !== 0) return prioDiff;
          return ra.left - rb.left;
        }
        return ra.top - rb.top;
      });

      measured.forEach(({ el }, idx) => {
        revealElement(el, baseDelayMs + Math.min(idx * stepMs, maxStaggerMs));
      });
    };

    const runInit = () => {
      const filterEligible = (elements: HTMLElement[]): HTMLElement[] =>
        elements.filter((el) => {
          if (el.classList.contains("sr-only")) return false;
          if (el.closest("[aria-label='Sorotan Utama Nirwana Art Studio Wonosobo']")) return false;
          if (el.closest("[data-no-scroll-reveal='true']")) return false;
          if (el.closest("dialog")) return false;
          if (
            TEXT_CHILD_TAGS.has(el.tagName) &&
            el.parentElement?.closest(CONTAINER_ANCESTOR_SELECTOR)
          ) {
            return false;
          }
          if (
            INTERACTIVE_CHILD_TAGS.has(el.tagName) &&
            (el.parentElement?.closest(CONTAINER_ANCESTOR_SELECTOR) ||
              el.parentElement?.closest(INLINE_ANCESTOR_SELECTOR))
          ) {
            return false;
          }
          return true;
        });

      const mainCandidates = filterEligible(
        Array.from(document.querySelectorAll<HTMLElement>(MAIN_REVEAL_SELECTOR))
      );
      const footerCandidates = filterEligible(
        Array.from(document.querySelectorAll<HTMLElement>(FOOTER_REVEAL_SELECTOR))
      );

      if (mainCandidates.length === 0 && footerCandidates.length === 0) return;

      const viewportH = window.innerHeight || 900;
      const initialEls: HTMLElement[] = [];
      const initialRects = new Map<HTMLElement, DOMRectReadOnly>();
      const pendingMainEls = new Set<HTMLElement>();
      const pendingFooterEls = new Set<HTMLElement>();

      // Phase 1 (read only)
      const measuredMain = mainCandidates.map((el) => ({
        el,
        rect: el.getBoundingClientRect(),
        tier: classifyMotionTier(el)
      }));
      const measuredFooter = footerCandidates.map((el) => ({
        el,
        rect: el.getBoundingClientRect(),
        tier: classifyMotionTier(el)
      }));

      // Phase 2 (write only)
      const prepare = (
        item: { el: HTMLElement; rect: DOMRect; tier: MotionTier },
        targetSet: Set<HTMLElement>,
        initialThreshold: number
      ) => {
        const { el, rect, tier } = item;
        el.dataset.motionTier = tier;
        el.dataset.scrollReveal = "hidden";
        if (rect.top < viewportH * initialThreshold && rect.bottom > 0) {
          initialEls.push(el);
          initialRects.set(el, rect);
        } else {
          targetSet.add(el);
        }
      };

      // Only reveal elements already comfortably in view at load time
      measuredMain.forEach((item) => prepare(item, pendingMainEls, 0.78));
      measuredFooter.forEach((item) => prepare(item, pendingFooterEls, 0.88));

      const revealInitial = () => {
        if (splashFallbackTimer) {
          window.clearTimeout(splashFallbackTimer);
          splashFallbackTimer = 0;
        }
        rafRevealId = window.requestAnimationFrame(() => {
          revealOrderedBatch(initialEls, INITIAL_BASE_DELAY_MS, 55, 330, initialRects);
        });
      };

      if (document.documentElement.dataset.splashActive === "true") {
        onSplashExit = () => revealInitial();
        window.addEventListener("nasw:splash-exit", onSplashExit, { once: true });
        splashFallbackTimer = window.setTimeout(revealInitial, 2800);
      } else {
        revealInitial();
      }

      // Main observer: triggers when element enters the middle viewing band (-22% bottom inset)
      // + 250ms psychological pause so animations glide in right as the user looks at the section.
      mainObserver = new IntersectionObserver(
        (entries) => {
          const ready: HTMLElement[] = [];
          const rects = new Map<HTMLElement, DOMRectReadOnly>();
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const target = entry.target as HTMLElement;
            if (target.dataset.scrollReveal === "hidden") {
              ready.push(target);
              rects.set(target, entry.boundingClientRect);
              pendingMainEls.delete(target);
            }
            mainObserver?.unobserve(target);
          }
          if (ready.length > 0) {
            revealOrderedBatch(ready, SCROLL_BASE_DELAY_MS, 55, 300, rects);
          }
        },
        {
          threshold: 0.08,
          rootMargin: "0px 0px -22% 0px"
        }
      );

      pendingMainEls.forEach((el) => mainObserver?.observe(el));

      footerObserver = new IntersectionObserver(
        (entries) => {
          const ready: HTMLElement[] = [];
          const rects = new Map<HTMLElement, DOMRectReadOnly>();
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const target = entry.target as HTMLElement;
            if (target.dataset.scrollReveal === "hidden") {
              ready.push(target);
              rects.set(target, entry.boundingClientRect);
              pendingFooterEls.delete(target);
            }
            footerObserver?.unobserve(target);
          }
          if (ready.length > 0) {
            revealOrderedBatch(ready, FOOTER_BASE_DELAY_MS, 50, 260, rects);
          }
        },
        {
          threshold: 0.05,
          rootMargin: "0px 0px -10% 0px"
        }
      );

      pendingFooterEls.forEach((el) => footerObserver?.observe(el));

      // Throttled safety sweep (220ms) matching the middle viewport band (0.76) or near-bottom
      onScrollSafety = () => {
        if (sweepTimer || (pendingMainEls.size === 0 && pendingFooterEls.size === 0)) return;
        sweepTimer = window.setTimeout(() => {
          sweepTimer = 0;
          const vh = window.innerHeight || 900;
          const nearBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 80;
          const ready: HTMLElement[] = [];
          const rects = new Map<HTMLElement, DOMRectReadOnly>();

          const sweep = (set: Set<HTMLElement>, obs: IntersectionObserver | null, cutoff: number) => {
            set.forEach((el) => {
              const rect = el.getBoundingClientRect();
              if (rect.top < vh * (nearBottom ? 1.0 : cutoff) && rect.bottom > 0) {
                ready.push(el);
                rects.set(el, rect);
                obs?.unobserve(el);
                set.delete(el);
              }
            });
          };

          sweep(pendingMainEls, mainObserver, 0.74);
          sweep(pendingFooterEls, footerObserver, 0.88);
          if (ready.length > 0) {
            revealOrderedBatch(ready, nearBottom ? 120 : SCROLL_BASE_DELAY_MS, 50, 260, rects);
          }
        }, 220);
      };

      window.addEventListener("scroll", onScrollSafety, { passive: true });
    };

    const scheduleInit = () => {
      initTimer = window.setTimeout(runInit, 60);
    };

    if (document.readyState === "complete") {
      scheduleInit();
    } else {
      window.addEventListener("load", scheduleInit, { once: true });
    }

    return () => {
      window.removeEventListener("load", scheduleInit);
      if (onSplashExit) window.removeEventListener("nasw:splash-exit", onSplashExit);
      if (onScrollSafety) window.removeEventListener("scroll", onScrollSafety);
      if (initTimer) window.clearTimeout(initTimer);
      if (sweepTimer) window.clearTimeout(sweepTimer);
      if (splashFallbackTimer) window.clearTimeout(splashFallbackTimer);
      settleTimers.forEach((id) => window.clearTimeout(id));
      window.cancelAnimationFrame(rafRevealId);
      mainObserver?.disconnect();
      footerObserver?.disconnect();
    };
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3px] z-[60] pointer-events-none bg-transparent"
    >
      <div
        ref={progressBarRef}
        className="h-full w-full origin-left"
        style={{
          transform: "scaleX(0)",
          background: "linear-gradient(90deg, #0B3B66 0%, #D4AF37 52%, #960E23 100%)"
        }}
      />
    </div>
  );
}
