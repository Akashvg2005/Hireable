'use client';

import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { CheckCircle2, FileText, Mic, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/primitives';

const WAVE_BARS = [24, 46, 70, 92, 58, 84, 40, 66, 95, 52, 34, 72];

/**
 * Hardware-accelerated CSS 3D floating product stage with cursor parallax.
 * Smooth on desktop & mid-range phones without heavy WebGL overhead.
 */
export function Hero3DStage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const smoothX = useSpring(rawX, { stiffness: 120, damping: 20, mass: 0.6 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 20, mass: 0.6 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-14, 14]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [12, -12]);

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
      className="relative w-full min-h-[380px] sm:min-h-[430px] flex items-center justify-center select-none"
      style={{ perspective: '1300px' }}
    >
      {/* Ambient glow */}
      <div className="pointer-events-none absolute -inset-6 bg-[radial-gradient(circle_at_35%_35%,rgba(37,99,235,0.28),transparent_55%),radial-gradient(circle_at_70%_70%,rgba(16,185,129,0.22),transparent_52%)] blur-2xl" />

      {/* 3D tilted multi-plane assembly */}
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-full max-w-[460px]"
      >
        {/* Base Layer: Evidence Matrix Card */}
        <div
          className="rounded-3xl bg-slate-900/95 border border-white/15 p-5 sm:p-6 text-white shadow-[0_30px_70px_-15px_rgba(2,6,23,0.65)] backdrop-blur-xl"
          style={{ transform: 'translateZ(0px)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Evidence Matrix · SDE-1
            </span>
            <Badge tone="emerald" className="bg-emerald-500/15 border-emerald-400/30 text-emerald-300">
              <ShieldCheck className="h-3 w-3" /> Transparent
            </Badge>
          </div>

          <div className="space-y-2.5">
            {[
              { title: 'TypeScript & React', sub: 'Assessment 82% · StudySync Repo', label: 'Evidenced', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' },
              { title: 'Next.js & REST APIs', sub: 'Project built · Add assessment', label: 'Partial', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/30' },
              { title: 'Docker & CI/CD', sub: 'Week 1–2 action task queued', label: 'Gap', cls: 'bg-rose-500/20 text-rose-200 border-rose-400/30' },
            ].map((row) => (
              <div
                key={row.title}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/[0.06] border border-white/10"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-white truncate">{row.title}</p>
                  <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">{row.sub}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${row.cls}`}>
                  {row.label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              No opaque single score
            </span>
            <span className="font-mono text-slate-300">asia-south1</span>
          </div>
        </div>

        {/* Floating Layer 2 (Top-Right): Gemini Live Badge */}
        <motion.div
          style={{ transform: 'translateZ(78px)' }}
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white text-slate-900 shadow-2xl shadow-blue-900/25 border border-slate-200 absolute -top-5 -right-6"
        >
          <span className="h-7 w-7 rounded-xl bg-blue-600 text-white flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-[11px] font-bold leading-none">Gemini Live AI</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Adaptive L4/5</p>
          </div>
        </motion.div>

        {/* Floating Layer 3 (Bottom-Left): Live HR Voice Coach Card */}
        <motion.div
          style={{ transform: 'translateZ(88px)' }}
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          className="hidden sm:block w-56 p-3.5 rounded-2xl bg-white text-slate-900 shadow-2xl shadow-slate-950/30 border border-slate-200 absolute -bottom-7 -left-8"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900">
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
              HR Voice Live
            </span>
            <span className="text-[10px] font-semibold text-emerald-600">128 WPM</span>
          </div>
          <div className="flex items-end gap-1 h-8 mb-2">
            {WAVE_BARS.map((h, i) => (
              <motion.span
                key={i}
                className="flex-1 rounded-full bg-gradient-to-t from-blue-600 to-emerald-400"
                animate={{ height: [`${Math.max(20, h * 0.45)}%`, `${h}%`, `${Math.max(18, h * 0.5)}%`] }}
                transition={{
                  duration: 1.2 + (i % 4) * 0.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: i * 0.08,
                }}
              />
            ))}
          </div>
          <p className="text-[10px] text-slate-600 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
            No-name intro passed · 0 fillers
          </p>
        </motion.div>

        {/* Floating Layer 4 (Bottom-Right): Resume Studio Pill */}
        <motion.div
          style={{ transform: 'translateZ(60px)' }}
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
          className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/95 text-white border border-white/15 shadow-xl absolute -bottom-4 -right-5"
        >
          <FileText className="h-3.5 w-3.5 text-emerald-300" />
          <span className="text-[10px] font-semibold">PDF &amp; DOCX Ready</span>
          <Mic className="h-3 w-3 text-blue-300 ml-1" />
        </motion.div>
      </motion.div>
    </div>
  );
}
