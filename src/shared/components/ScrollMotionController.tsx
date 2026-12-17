"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const MAIN_REVEAL_SELECTOR = [
  "main section h1",
  "main section h2",
  "main section h3",
  "main section h4",
  "main section p",
  "main section li",
  "main section blockquote",
  "main section figcaption",
  "main section nav[aria-label='Breadcrumb']",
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

export function ScrollMotionController() {
  const pathname = usePathname();
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Subtle top scroll progress bar
  useEffect(() => {
    const bar = progressBarRef.current;
    if (!bar) return;

    let ticking = false;
    const updateProgress = () => {
      ticking = false;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  // Editorial smooth fade-up reveal on scroll (uses data-scroll-reveal so React className hydration never conflicts)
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
    let onBottomFallback: (() => void) | null = null;

    const revealElement = (el: HTMLElement, delayMs: number) => {
      if (el.dataset.scrollReveal === "visible" || el.dataset.scrollReveal === "settled") return;
      el.style.transitionDelay = `${delayMs}ms`;
      el.dataset.scrollReveal = "visible";

      // Once the 2300ms reveal finishes, mark "settled" so buttons/cards immediately regain snappy 280ms hover transitions
      const settleId = window.setTimeout(() => {
        if (el.dataset.scrollReveal === "visible") {
          el.dataset.scrollReveal = "settled";
          el.style.transitionDelay = "";
        }
      }, 2350 + delayMs);
      settleTimers.push(settleId);
    };

    // Wait until initial hydration settles (covered seamlessly by SplashScreen on initial load)
    const runInit = () => {
      const filterEligible = (elements: HTMLElement[]): HTMLElement[] =>
        elements.filter((el) => {
          if (el.classList.contains("sr-only")) return false;
          if (el.closest("[aria-label='Sorotan Utama Nirwana Art Studio Wonosobo']")) return false;
          if (el.closest("[data-no-scroll-reveal='true']")) return false;
          if (el.closest("dialog")) return false;
          // Check ONLY ancestors (parentElement.closest) so elements that carry data-reveal themselves are never skipped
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
      const pendingMainEls = new Set<HTMLElement>();
      const pendingFooterEls = new Set<HTMLElement>();

      mainCandidates.forEach((el) => {
        el.dataset.scrollReveal = "hidden";
        const rect = el.getBoundingClientRect();
        // Only reveal immediately if already well inside the visible viewport on load
        if (rect.top < viewportH * 0.78 && rect.bottom > 0) {
          initialEls.push(el);
        } else {
          pendingMainEls.add(el);
        }
      });

      footerCandidates.forEach((el) => {
        el.dataset.scrollReveal = "hidden";
        const rect = el.getBoundingClientRect();
        if (rect.top < viewportH * 0.88 && rect.bottom > 0) {
          initialEls.push(el);
        } else {
          pendingFooterEls.add(el);
        }
      });

      const revealInitial = () => {
        if (splashFallbackTimer) {
          window.clearTimeout(splashFallbackTimer);
          splashFallbackTimer = 0;
        }
        rafRevealId = window.requestAnimationFrame(() => {
          initialEls.forEach((el, idx) => {
            revealElement(el, Math.min(idx * 110, 440));
          });
        });
      };

      // If SplashScreen is still active, wait until blur begins clearing so user sees the 2300ms glide
      if (document.documentElement.dataset.splashActive === "true") {
        onSplashExit = () => {
          revealInitial();
        };
        window.addEventListener("nasw:splash-exit", onSplashExit, { once: true });
        splashFallbackTimer = window.setTimeout(revealInitial, 3400);
      } else {
        revealInitial();
      }

      // Main content: trigger only AFTER element has scrolled well into the viewport (-20% bottom inset)
      mainObserver = new IntersectionObserver(
        (entries) => {
          let batchIdx = 0;
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const target = entry.target as HTMLElement;
            if (target.dataset.scrollReveal === "hidden") {
              revealElement(target, Math.min(batchIdx * 100, 400));
              pendingMainEls.delete(target);
              batchIdx++;
            }
            mainObserver?.unobserve(target);
          }
        },
        {
          threshold: 0.08,
          rootMargin: "0px 0px -20% 0px"
        }
      );

      pendingMainEls.forEach((el) => {
        mainObserver?.observe(el);
      });

      // Footer content: gentle -6% bottom inset so bottom-of-page text always reveals cleanly
      footerObserver = new IntersectionObserver(
        (entries) => {
          let batchIdx = 0;
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const target = entry.target as HTMLElement;
            if (target.dataset.scrollReveal === "hidden") {
              revealElement(target, Math.min(batchIdx * 80, 360));
              pendingFooterEls.delete(target);
              batchIdx++;
            }
            footerObserver?.unobserve(target);
          }
        },
        {
          threshold: 0.05,
          rootMargin: "0px 0px -6% 0px"
        }
      );

      pendingFooterEls.forEach((el) => {
        footerObserver?.observe(el);
      });

      // Safety fallback: when user scrolls near the very bottom of page, reveal any visible remaining elements
      onBottomFallback = () => {
        if (pendingMainEls.size === 0 && pendingFooterEls.size === 0) return;
        const nearBottom =
          window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 100;
        if (!nearBottom) return;
        let idx = 0;
        const flushSet = (set: Set<HTMLElement>, obs: IntersectionObserver | null) => {
          set.forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight) {
              revealElement(el, Math.min(idx * 80, 360));
              obs?.unobserve(el);
              set.delete(el);
              idx++;
            }
          });
        };
        flushSet(pendingMainEls, mainObserver);
        flushSet(pendingFooterEls, footerObserver);
      };
      window.addEventListener("scroll", onBottomFallback, { passive: true });
    };

    const scheduleInit = () => {
      initTimer = window.setTimeout(runInit, 220);
    };

    if (document.readyState === "complete") {
      scheduleInit();
    } else {
      window.addEventListener("load", scheduleInit, { once: true });
    }

    return () => {
      window.removeEventListener("load", scheduleInit);
      if (onSplashExit) window.removeEventListener("nasw:splash-exit", onSplashExit);
      if (onBottomFallback) window.removeEventListener("scroll", onBottomFallback);
      if (initTimer) window.clearTimeout(initTimer);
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
        className="h-full w-full origin-left bg-gradient-to-r from-[#0E3A5D] via-[#D4AF37] to-[#8B0000]"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
