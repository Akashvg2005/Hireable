'use client';

import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { CheckCircle2, FileText, Mic, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';

const WAVE_BARS = [28, 56, 82, 96, 62, 88, 44, 70, 92, 50, 38, 76];

/**
 * Bright, airy, sculptural 3D product stage with smooth cursor parallax.
 * Uses crisp ivory/white planes, soft warm shadows, and zero overlapping clutter.
 */
export function Hero3DStage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const smoothX = useSpring(rawX, { stiffness: 110, damping: 22, mass: 0.65 });
  const smoothY = useSpring(rawY, { stiffness: 110, damping: 22, mass: 0.65 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [9, -9]);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative w-full py-10 sm:py-12 px-4 sm:px-8 flex items-center justify-center select-none"
      style={{ perspective: '1400px' }}
    >
      {/* Soft warm sunlit aura behind the stage */}
      <div className="pointer-events-none absolute inset-0 rounded-[48px] bg-[radial-gradient(circle_at_25%_25%,rgba(251,146,60,0.22),transparent_52%),radial-gradient(circle_at_78%_30%,rgba(59,130,246,0.18),transparent_50%),radial-gradient(circle_at_55%_85%,rgba(16,185,129,0.2),transparent_52%)] blur-2xl" />

      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-full max-w-[440px]"
      >
        {/* Main Elevated Card: Evidence Matrix */}
        <div
          className="rounded-[28px] bg-white border border-slate-200/90 p-6 shadow-[0_32px_70px_-20px_rgba(15,23,42,0.16),0_4px_16px_rgba(15,23,42,0.04)]"
          style={{ transform: 'translateZ(10px)' }}
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Target Role
              </p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                Full-Stack Engineer (SDE-1)
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
              <ShieldCheck className="h-3.5 w-3.5" /> Verified
            </span>
          </div>

          <div className="space-y-2.5">
            {[
              {
                title: 'TypeScript & React',
                sub: 'Assessment 82% · StudySync Repo',
                badge: 'Evidenced',
                cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
              },
              {
                title: 'Next.js & REST APIs',
                sub: 'Project built · Add assessment',
                badge: 'Partial',
                cls: 'bg-amber-50 text-amber-800 border-amber-200/80',
              },
              {
                title: 'Docker & CI/CD',
                sub: 'Week 1–2 roadmap task queued',
                badge: 'Gap',
                cls: 'bg-orange-50 text-orange-700 border-orange-200/80',
              },
            ].map((row) => (
              <div
                key={row.title}
                className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl bg-[#FAF9F6] border border-slate-200/70"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{row.title}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{row.sub}</p>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${row.cls}`}>
                  {row.badge}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
              Explainable evidence, zero black box
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
              <FileText className="h-3.5 w-3.5" /> PDF/DOCX
            </span>
          </div>
        </div>

        {/* Floating Top-Right Pill: Gemini Live */}
        <motion.div
          style={{ transform: 'translateZ(68px)' }}
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
          className="hidden sm:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-900 text-white shadow-[0_18px_36px_-10px_rgba(15,23,42,0.35)] border border-slate-800 absolute -top-5 -right-7"
        >
          <span className="h-7 w-7 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </span>
          <div className="leading-tight">
            <p className="text-[11px] font-bold">Gemini Live AI</p>
            <p className="text-[10px] text-slate-300">Adaptive · L4 / 5</p>
          </div>
        </motion.div>

        {/* Floating Bottom-Left Card: Live HR Voice Coach */}
        <motion.div
          style={{ transform: 'translateZ(78px)' }}
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
          className="hidden sm:block w-[228px] p-4 rounded-2xl bg-white/95 backdrop-blur-md text-slate-900 shadow-[0_24px_48px_-14px_rgba(15,23,42,0.2)] border border-slate-200/90 absolute -bottom-8 -left-9"
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900">
              <Mic className="h-3.5 w-3.5 text-orange-600" />
              HR Voice Coach
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              128 WPM
            </span>
          </div>
          <div className="flex items-end gap-1 h-7 mb-2.5">
            {WAVE_BARS.map((h, i) => (
              <motion.span
                key={i}
                className="flex-1 rounded-full bg-gradient-to-t from-orange-500 via-blue-500 to-emerald-400"
                animate={{ height: [`${Math.max(22, h * 0.45)}%`, `${h}%`, `${Math.max(20, h * 0.5)}%`] }}
                transition={{
                  duration: 1.15 + (i % 4) * 0.18,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: i * 0.07,
                }}
              />
            ))}
          </div>
          <p className="text-[10px] font-medium text-slate-600 flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            No-name intro passed · 0 fillers
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
