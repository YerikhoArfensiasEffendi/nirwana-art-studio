"use client";

import { useEffect, useRef, useState } from "react";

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
  durationMs = 2300,
  delayMs = 0,
  formatThousands = false,
  className = ""
}: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [displayValue, setDisplayValue] = useState<number>(0);
  const completedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (completedRef.current) {
      setDisplayValue(target);
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      completedRef.current = true;
      setDisplayValue(target);
      return;
    }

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

        const tick = (now: number) => {
          if (cancelled) return;
          const progress = Math.min(1, (now - startTime) / durationMs);
          // Exponential ease-out for luxurious smooth deceleration
          const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
          setDisplayValue(Math.round(target * eased));

          if (progress < 1) {
            rafId = window.requestAnimationFrame(tick);
          } else {
            completedRef.current = true;
            setDisplayValue(target);
          }
        };

        rafId = window.requestAnimationFrame(tick);
      }, delayMs);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          runAnimation();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -20% 0px" }
    );

    observer.observe(el);

    return () => {
      cancelled = true;
      observer.disconnect();
      if (timeoutId) window.clearTimeout(timeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, durationMs, delayMs]);

  return (
    <span
      ref={ref}
      aria-label={`${prefix}${formatNumber(target, formatThousands)}${suffix}`}
      className={`tabular-nums inline-block ${className}`}
    >
      {prefix}
      <span>{formatNumber(displayValue, formatThousands)}</span>
      {suffix && <span className={suffixClassName}>{suffix}</span>}
    </span>
  );
}
