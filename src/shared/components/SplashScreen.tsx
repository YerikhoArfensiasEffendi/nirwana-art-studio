"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SITE_CONFIG } from "@/config/site";

type SplashMode = "initial" | "route";
type SplashPhase = "active" | "exiting" | "done";

export function SplashScreen() {
  const pathname = usePathname();
  const [mode, setMode] = useState<SplashMode>("initial");
  // Start already blurred on SSR/initial paint so unrendered page never flashes behind it
  const [phase, setPhase] = useState<SplashPhase>("active");
  const [animKey, setAnimKey] = useState<number>(0);

  const prevPathnameRef = useRef<string>(pathname);
  const navigatingRef = useRef<boolean>(false);
  const navStartTimeRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (phase === "active") {
      document.documentElement.dataset.splashActive = "true";
    } else {
      delete document.documentElement.dataset.splashActive;
      window.dispatchEvent(new Event("nasw:splash-exit"));
    }
    return () => {
      if (phase === "done") {
        delete document.documentElement.dataset.splashActive;
      }
    };
  }, [phase]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  // 1. Initial page load (~3000ms cinematic choreography: blurred from frame 0 -> logo rises -> waits for load/fonts/paint -> bouncy exit -> unblur)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setPhase("done");
      return;
    }

    let cancelled = false;
    const minHoldUntilExitMs = 2150;
    const exitDurationMs = 920;
    const maxTimeoutMs = 4500;
    const startTime = performance.now();

    const triggerExit = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startTime;
      const waitRemaining = Math.max(0, minHoldUntilExitMs - elapsed);

      scheduleTimeout(() => {
        if (cancelled) return;
        setPhase("exiting");
        scheduleTimeout(() => {
          if (!cancelled && !navigatingRef.current) {
            setPhase("done");
          }
        }, exitDurationMs);
      }, waitRemaining);
    };

    const waitForDeviceRender = async () => {
      const pageLoaded =
        document.readyState === "complete"
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              window.addEventListener("load", () => resolve(), { once: true });
            });

      const fontsReady =
        "fonts" in document ? document.fonts.ready.then(() => undefined) : Promise.resolve();

      const paintSettled = new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => resolve());
        });
      });

      const safetyCap = new Promise<void>((resolve) => {
        scheduleTimeout(resolve, maxTimeoutMs);
      });

      await Promise.race([
        Promise.all([pageLoaded, fontsReady, paintSettled]),
        safetyCap
      ]);
      triggerExit();
    };

    void waitForDeviceRender();

    return () => {
      cancelled = true;
      clearTimers();
    };
  }, []);

  // 2. Listen for internal link clicks to show loading overlay while the device renders the next page
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) return;

    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      if (nextUrl.pathname === window.location.pathname) return;

      clearTimers();
      navigatingRef.current = true;
      navStartTimeRef.current = performance.now();
      setMode("route");
      setAnimKey((k) => k + 1);
      setPhase("active");

      // Safety fallback in case navigation is aborted or slow
      scheduleTimeout(() => {
        if (!navigatingRef.current) return;
        navigatingRef.current = false;
        setPhase("exiting");
        scheduleTimeout(() => {
          if (!navigatingRef.current) setPhase("done");
        }, 720);
      }, 4500);
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, []);

  // 3. When pathname finishes updating & new page has painted on device, exit loading smoothly
  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    if (!navigatingRef.current) return;

    let cancelled = false;
    const minRouteVisibleMs = 880;
    const exitDurationMs = 880;

    // Wait for 2 animation frames + fonts so the device finishes rendering the new route cleanly
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (cancelled) return;
        const elapsed = performance.now() - navStartTimeRef.current;
        const waitRemaining = Math.max(0, minRouteVisibleMs - elapsed);

        clearTimers();
        scheduleTimeout(() => {
          if (cancelled) return;
          navigatingRef.current = false;
          setPhase("exiting");
          scheduleTimeout(() => {
            if (!cancelled && !navigatingRef.current) {
              setPhase("done");
            }
          }, exitDurationMs);
        }, waitRemaining);
      });
    });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (phase === "done") return null;

  const isExiting = phase === "exiting";
  const isRouteMode = mode === "route";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat Nirwana Art Studio Wonosobo"
      className={`fixed inset-0 z-[99999] flex items-center justify-center ${
        isExiting ? "pointer-events-none" : ""
      }`}
      style={{
        background: isExiting
          ? "linear-gradient(135deg, rgba(11, 59, 102, 0) 0%, rgba(150, 14, 35, 0) 100%)"
          : "linear-gradient(135deg, rgba(11, 59, 102, 0.44) 0%, rgba(150, 14, 35, 0.42) 100%)",
        backdropFilter: isExiting ? "blur(0px)" : "blur(26px)",
        WebkitBackdropFilter: isExiting ? "blur(0px)" : "blur(26px)",
        opacity: isExiting ? 0 : 1,
        transition: isExiting
          ? "backdrop-filter 740ms cubic-bezier(0.16, 1, 0.3, 1) 240ms, -webkit-backdrop-filter 740ms cubic-bezier(0.16, 1, 0.3, 1) 240ms, background 740ms ease-out 240ms, opacity 740ms ease-out 240ms"
          : "backdrop-filter 420ms ease-out, -webkit-backdrop-filter 420ms ease-out, background 420ms ease-out"
      }}
    >
      <img
        key={`splash-${mode}-${animKey}`}
        src={SITE_CONFIG.logoPath}
        alt={`Logo ${SITE_CONFIG.name}`}
        width={144}
        height={144}
        className={`w-28 h-28 sm:w-36 sm:h-36 object-contain drop-shadow-[0_14px_34px_rgba(0,0,0,0.35)] ${
          isExiting
            ? "splash-logo-exit"
            : isRouteMode
              ? "splash-logo-enter-fast"
              : "splash-logo-enter"
        }`}
      />
    </div>
  );
}
