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
  if (
    tag === "BUTTON" ||
    tag === "A" ||
    el.getAttribute("role") === "tablist"
  ) {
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
      return 580;
    case "action":
      return 700;
    case "asset":
      return 920;
    default:
      return 780;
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

  // 1. Hooke's Law Spring-Damper Scroll Progress Bar + Gentle Inertial Parallax on [data-parallax]
  useEffect(() => {
    const bar = progressBarRef.current;
    if (!bar) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let currentRatio = 0;
    let velocity = 0;
    let targetRatio = 0;
    let rafId = 0;

    const parallaxNodes = prefersReducedMotion
      ? []
      : Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]")).map((el) => {
          // Inline transition:none so the per-frame writes are not re-smoothed by
          // Tailwind's transition-transform (that double easing felt laggy).
          el.style.transition = "none";
          return {
            el,
            frame: el.parentElement ?? el,
            strength: Number(el.dataset.parallax) || 14,
            currentY: 0,
            lastWritten: ""
          };
        });

    const computeTargetRatio = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      targetRatio =
        docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    };

    const tickPhysics = () => {
      rafId = 0;
      computeTargetRatio();

      let needsNextFrame = false;

      if (prefersReducedMotion) {
        currentRatio = targetRatio;
        bar.style.transform = `scaleX(${currentRatio})`;
      } else {
        // Spring-damper integration (stiffness = 0.16, damping = 0.76)
        const force = (targetRatio - currentRatio) * 0.16;
        velocity = (velocity + force) * 0.76;
        currentRatio += velocity;

        if (Math.abs(targetRatio - currentRatio) > 0.0004 || Math.abs(velocity) > 0.0004) {
          needsNextFrame = true;
        } else {
          currentRatio = targetRatio;
          velocity = 0;
        }
        bar.style.transform = `scaleX(${Math.min(1, Math.max(0, currentRatio))})`;

        // Subtle GPU micro-parallax for showcase assets in viewport.
        // All layout reads happen first, then all style writes, so the browser
        // never has to recalculate layout in the middle of the loop.
        const vh = window.innerHeight || 900;
        const rects = parallaxNodes.map((item) => item.frame.getBoundingClientRect());
        for (let i = 0; i < parallaxNodes.length; i++) {
          const item = parallaxNodes[i]!;
          const rect = rects[i]!;
          if (rect.bottom < -120 || rect.top > vh + 120) continue;
          const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
          const targetY = Math.max(-item.strength, Math.min(item.strength, centerOffset * item.strength * -1.4));
          item.currentY += (targetY - item.currentY) * 0.14;
          if (Math.abs(targetY - item.currentY) > 0.08) {
            needsNextFrame = true;
          } else {
            item.currentY = targetY;
          }
          const next = `translate3d(0, ${item.currentY.toFixed(1)}px, 0) scale(1.06)`;
          if (next !== item.lastWritten) {
            item.lastWritten = next;
            item.el.style.transform = next;
          }
        }
      }

      if (needsNextFrame) {
        rafId = window.requestAnimationFrame(tickPhysics);
      }
    };

    const wakePhysics = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tickPhysics);
      }
    };

    wakePhysics();
    window.addEventListener("scroll", wakePhysics, { passive: true });
    window.addEventListener("resize", wakePhysics, { passive: true });

    return () => {
      window.removeEventListener("scroll", wakePhysics);
      window.removeEventListener("resize", wakePhysics);
      if (rafId) window.cancelAnimationFrame(rafId);
      for (const item of parallaxNodes) {
        item.el.style.transform = "";
        item.el.style.transition = "";
      }
    };
  }, [pathname]);

  // 1B. Delegated 3D Perspective Tilt + Cursor Glare ([data-tilt]) & Magnetic Pull ([data-magnetic])
  // Works seamlessly even on dynamically swapped tab panels with minimal listener overhead.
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
    // Rects are cached per hover session: measuring a tilted/translated element
    // every move fed its own transform back into the math and caused jitter.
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
      el.style.transition = "transform 520ms cubic-bezier(0.16, 1, 0.3, 1)";
      el.style.transform = "";
    };

    const resetMagnetic = (el: HTMLElement | null) => {
      if (!el) return;
      rectCache.delete(el);
      el.style.transition = "transform 540ms cubic-bezier(0.34, 1.56, 0.64, 1)";
      el.style.transform = "";
    };

    const processPointer = () => {
      pointerRaf = 0;
      const e = pendingEvent;
      pendingEvent = null;
      if (!e) return;
      const target = e.target as HTMLElement | null;

      // 3D Tilt + radial light glare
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
        const maxDeg = Number(tiltEl.dataset.tilt) || 5;
        const rect = getRect(tiltEl);
        if (rect.width > 0 && rect.height > 0) {
          const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
          const rotY = (px - 0.5) * maxDeg * 2;
          const rotX = (0.5 - py) * maxDeg * 2;
          tiltEl.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
          tiltEl.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
          tiltEl.style.setProperty("--glare-opacity", "1");
          tiltEl.style.transition = "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)";
          tiltEl.style.transform = `perspective(920px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -4px, 0)`;
        }
      }

      // Subtle Magnetic Attraction on primary buttons & icons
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
        const strength = Number(magEl.dataset.magnetic) || 6;
        const rect = getRect(magEl);
        if (rect.width > 0 && rect.height > 0) {
          const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          const tx = Math.max(-strength, Math.min(strength, dx * strength));
          const ty = Math.max(-strength, Math.min(strength, dy * strength));
          magEl.style.transition = "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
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

  // 2. Logical Reading-Order Sequential Reveal with Mass-Tiered Spring Physics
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

    // Sort a batch strictly in natural human reading order (top->bottom row bands, then semantic role, then left->right).
    // Rects are measured once per element up front (or reused from IntersectionObserver entries)
    // instead of inside the comparator, which forced O(n log n) layout reads.
    const revealOrderedBatch = (
      elements: HTMLElement[],
      stepMs: number,
      maxDelayMs: number,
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
        revealElement(el, Math.min(idx * stepMs, maxDelayMs));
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

      // Phase 1 (read only): measure everything before touching any attribute,
      // otherwise each write+read pair forces a synchronous layout.
      const measuredMain = mainCandidates.map((el) => ({ el, rect: el.getBoundingClientRect(), tier: classifyMotionTier(el) }));
      const measuredFooter = footerCandidates.map((el) => ({ el, rect: el.getBoundingClientRect(), tier: classifyMotionTier(el) }));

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

      measuredMain.forEach((item) => prepare(item, pendingMainEls, 0.88));
      measuredFooter.forEach((item) => prepare(item, pendingFooterEls, 0.94));

      const revealInitial = () => {
        if (splashFallbackTimer) {
          window.clearTimeout(splashFallbackTimer);
          splashFallbackTimer = 0;
        }
        rafRevealId = window.requestAnimationFrame(() => {
          revealOrderedBatch(initialEls, 70, 460, initialRects);
        });
      };

      if (document.documentElement.dataset.splashActive === "true") {
        onSplashExit = () => revealInitial();
        window.addEventListener("nasw:splash-exit", onSplashExit, { once: true });
        splashFallbackTimer = window.setTimeout(revealInitial, 3200);
      } else {
        revealInitial();
      }

      // Main observer: responsive -8% bottom inset so elements glide in naturally as you read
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
            revealOrderedBatch(ready, 70, 420, rects);
          }
        },
        {
          threshold: 0.05,
          rootMargin: "0px 0px -8% 0px"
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
            revealOrderedBatch(ready, 65, 390, rects);
          }
        },
        {
          threshold: 0.03,
          rootMargin: "0px 0px -4% 0px"
        }
      );

      pendingFooterEls.forEach((el) => footerObserver?.observe(el));

      // Scroll safety sweep: ensures no element already comfortably inside viewport stays hidden during fast wheel flicks.
      // Throttled (not every frame): it measures every pending element, which is too heavy to run at 60fps
      // alongside the reveal transitions. IntersectionObserver handles the normal case.
      onScrollSafety = () => {
        if (sweepTimer || (pendingMainEls.size === 0 && pendingFooterEls.size === 0)) return;
        sweepTimer = window.setTimeout(() => {
          sweepTimer = 0;
          const vh = window.innerHeight || 900;
          const nearBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 80;
          const ready: HTMLElement[] = [];
          const rects = new Map<HTMLElement, DOMRectReadOnly>();

          const sweep = (set: Set<HTMLElement>, obs: IntersectionObserver | null) => {
            set.forEach((el) => {
              const rect = el.getBoundingClientRect();
              if (rect.top < vh * (nearBottom ? 1.02 : 0.9) && rect.bottom > 0) {
                ready.push(el);
                rects.set(el, rect);
                obs?.unobserve(el);
                set.delete(el);
              }
            });
          };

          sweep(pendingMainEls, mainObserver);
          sweep(pendingFooterEls, footerObserver);
          if (ready.length > 0) {
            revealOrderedBatch(ready, 65, 390, rects);
          }
        }, 160);
      };

      window.addEventListener("scroll", onScrollSafety, { passive: true });
    };

    const scheduleInit = () => {
      initTimer = window.setTimeout(runInit, 120);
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
