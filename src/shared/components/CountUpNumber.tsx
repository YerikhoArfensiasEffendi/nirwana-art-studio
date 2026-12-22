"use client";

import { useEffect, useRef } from "react";

const CENTER_REVEAL_ROOT_MARGIN = "0px 0px -20% 0px";
const REVEAL_PAUSE_MS = 250;

interface CountUpNumberProps {
  readonly target: number;
  readonly prefix?: string;
  readonly suffix?: string;
  readonly suffixClassName?: string;
  readonly durationMs?: number;
  readonly delayMs?: number;
  readonly formatThousands?: boolean;
  readonly className?: string;
}

function formatNumber(value: number, formatThousands: boolean): string {
  if (!formatThousands) return String(value);
  return new Intl.NumberFormat("id-ID").format(value);
}

export function CountUpNumber({
  target,
  prefix = "",
  suffix = "",
  suffixClassName,
  durationMs = 1350,
  delayMs = 0,
  formatThousands = false,
  className = ""
}: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const valueRef = useRef<HTMLSpanElement | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    const valueEl = valueRef.current;
    if (!el || !valueEl) return;

    if (completedRef.current) {
      valueEl.textContent = formatNumber(target, formatThousands);
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      completedRef.current = true;
      valueEl.textContent = formatNumber(target, formatThousands);
      return;
    }

    valueEl.textContent = "0";

    let cancelled = false;
    let started = false;
    let rafId = 0;
    let timeoutId = 0;

    const runAnimation = () => {
      if (started || cancelled) return;
      started = true;

      timeoutId = window.setTimeout(() => {
        if (cancelled) return;
        const startTime = performance.now();
        let lastRendered = -1;

        const tick = (now: number) => {
          if (cancelled) return;
          const progress = Math.min(1, (now - startTime) / durationMs);
          const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
          const next = Math.round(target * eased);
          if (next !== lastRendered) {
            lastRendered = next;
            valueEl.textContent = formatNumber(next, formatThousands);
          }

          if (progress < 1) {
            rafId = window.requestAnimationFrame(tick);
          } else {
            completedRef.current = true;
            valueEl.textContent = formatNumber(target, formatThousands);
          }
        };

        rafId = window.requestAnimationFrame(tick);
      }, REVEAL_PAUSE_MS + delayMs);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          runAnimation();
        }
      },
      { threshold: 0.15, rootMargin: CENTER_REVEAL_ROOT_MARGIN }
    );

    observer.observe(el);

    return () => {
      cancelled = true;
      observer.disconnect();
      if (timeoutId) window.clearTimeout(timeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, durationMs, delayMs, formatThousands]);

  return (
    <span
      ref={ref}
      aria-label={`${prefix}${formatNumber(target, formatThousands)}${suffix}`}
      className={`tabular-nums inline-block ${className}`}
    >
      {prefix}
      <span ref={valueRef}>{formatNumber(target, formatThousands)}</span>
      {suffix && <span className={suffixClassName}>{suffix}</span>}
    </span>
  );
}
