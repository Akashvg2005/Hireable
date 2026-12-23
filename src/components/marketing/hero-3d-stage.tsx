'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { AssessmentTrendChart, MatchStackedBar } from '@/components/charts/career-charts';

const PREVIEW_TREND = [
  { id: 't1', label: 'SQL', sublabel: 'Oct', value: 54, detail: 'SQL · Basic' },
  { id: 't2', label: 'DSA', sublabel: 'Oct', value: 58, detail: 'DSA · Intermediate' },
  { id: 't3', label: 'DSA', sublabel: 'Nov', value: 68, detail: 'DSA · Intermediate' },
  { id: 't4', label: 'React', sublabel: 'Dec', value: 78, detail: 'React · Advanced' },
  { id: 't5', label: 'TS', sublabel: 'Dec', value: 82, detail: 'TypeScript · Advanced' },
];

/**
 * Restrained architectural product preview with subtle scroll-linked parallax.
 * Shows real SVG charts instead of floating gimmicks or neon gradients.
 */
export function Hero3DStage() {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [16, -16]);

  return (
    <div ref={ref} className="w-full">
      <motion.div
        style={{ y }}
        className="rounded-xl bg-white border border-[#e6e5e0] shadow-[0_18px_45px_-24px_rgba(20,22,25,0.16)] overflow-hidden"
      >
        {/* Minimal workspace top bar */}
        <div className="px-5 py-3.5 border-b border-[#efeee9] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e6e5e0]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#e6e5e0]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#e6e5e0]" />
            <span className="ml-2 text-xs font-medium text-[#64676e]">
              Career overview
            </span>
          </div>
          <span className="text-[11px] font-medium text-[#166534]">
            Full-Stack Engineer
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Job Match Summary */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-[#141619]">
                Role requirement coverage
              </p>
              <span className="text-xs text-[#64676e] tabular-nums">
                11 requirements
              </span>
            </div>
            <MatchStackedBar evidenced={6} partial={3} gap={2} unknown={0} />
          </div>

          <div className="border-t border-[#efeee9]" />

          {/* Real SVG Assessment Trend Chart */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-[#141619]">
                Assessment progression
              </p>
              <span className="text-[11px] text-[#64676e] tabular-nums">
                Last 3 months
              </span>
            </div>
            <AssessmentTrendChart data={PREVIEW_TREND} height={190} />
          </div>

          {/* Crisp 2-column summary row */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-lg bg-[#f9f9f7] border border-[#efeee9]">
              <p className="text-[10.5px] text-[#64676e]">Next priority gap</p>
              <p className="text-xs font-semibold text-[#141619] mt-0.5">
                Docker &amp; CI/CD pipelines
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#f9f9f7] border border-[#efeee9]">
              <p className="text-[10.5px] text-[#64676e]">Latest HR practice</p>
              <p className="text-xs font-semibold text-[#141619] mt-0.5 tabular-nums">
                128 WPM · Balanced pace
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
