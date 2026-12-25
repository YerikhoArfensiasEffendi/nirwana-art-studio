"use client";

import type { StudioMetric } from "@/modules/profile";
import { CountUpNumber } from "@/shared/components/CountUpNumber";

interface MetricsCounterStripProps {
  readonly metrics: readonly StudioMetric[];
}

function parseMetricValue(raw: string): { target: number; suffix: string } {
  const match = /^(\d+)(.*)$/.exec(raw.trim());
  if (!match) return { target: 0, suffix: raw };
  return {
    target: parseInt(match[1] ?? "0", 10),
    suffix: match[2] ?? ""
  };
}

export function MetricsCounterStrip({ metrics }: MetricsCounterStripProps) {
  return (
    <section className="w-full bg-white py-10 sm:py-14 lg:py-16">
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-y-10 lg:gap-x-0 lg:gap-y-0 lg:divide-x lg:divide-slate-200">
          {metrics.map((metric, idx) => {
            const { target, suffix } = parseMetricValue(metric.value);

            return (
              <div
                key={metric.label}
                data-reveal="true"
                className="group flex flex-col pr-2 sm:pr-4 lg:px-8 first:lg:pl-0 last:lg:pr-0 transition-transform duration-300 ease-out hover:-translate-y-1"
              >
                <p className="text-3xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-none text-[#0B3B66] transition-colors duration-300 group-hover:text-[#960E23]">
                  <CountUpNumber
                    target={target}
                    suffix={suffix}
                    suffixClassName="text-[#960E23] group-hover:text-[#0B3B66] transition-colors duration-300"
                    durationMs={1550}
                    delayMs={idx * 110}
                  />
                </p>
                <p className="mt-3 text-sm sm:text-base font-bold text-slate-900 leading-snug transition-colors duration-300 group-hover:text-[#0B3B66]">
                  {metric.label}
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-500 leading-relaxed">
                  {metric.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
