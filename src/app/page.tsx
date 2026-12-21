'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  Layers,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { BrandMark } from '@/components/layout/app-shell';
import { Hero3DStage } from '@/components/marketing/hero-3d-stage';
import { TiltCard3D } from '@/components/marketing/tilt-card-3d';
import { ScrollProgressBar, ScrollReveal } from '@/components/marketing/scroll-reveal';
import { useApp } from '@/components/providers/app-provider';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

const LOOP_STEPS = [
  {
    icon: UserCheck,
    step: '01',
    title: 'Professional Profile',
    desc: 'Unite education, projects, internships, certifications, and goals in one persistent identity.',
    href: '/profile',
    accent: 'bg-orange-50 text-orange-600 border-orange-200/80',
  },
  {
    icon: Layers,
    step: '02',
    title: 'Skill Catalogue',
    desc: '17 searchable domains, custom skills, prerequisite graph, and linked project evidence.',
    href: '/skills',
    accent: 'bg-blue-50 text-blue-600 border-blue-200/80',
  },
  {
    icon: Sparkles,
    step: '03',
    title: 'Adaptive Assessment',
    desc: 'Diagnostic MCQs and descriptive prompts that adjust difficulty live — never one-shot judgement.',
    href: '/assessments',
    accent: 'bg-violet-50 text-violet-600 border-violet-200/80',
  },
  {
    icon: Briefcase,
    step: '04',
    title: 'JD & Gap Analysis',
    desc: 'Upload any PDF or DOCX JD and label requirements: Evidenced, Partial, Gap, or Unknown.',
    href: '/jobs',
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  },
  {
    icon: Target,
    step: '05',
    title: 'Prep, Voice & Resume',
    desc: 'Weekly roadmap, Live HR Voice Coach, and truthful PDF/DOCX Resume Studio.',
    href: '/resume',
    accent: 'bg-slate-100 text-slate-800 border-slate-200/80',
  },
];

const SHOWCASE_TABS = [
  {
    id: 'voice',
    label: 'Live HR Voice Coach',
    icon: Mic,
    eyebrow: 'Hands-Free Two-Way Voice',
    title: 'Practice tricky HR questions out loud before the real room.',
    desc: 'The HR interviewer speaks your question aloud, automatically turns on your mic, streams live speech-to-text captions, and responds naturally — even saying “come again” or catching if you slip your name into “Introduce yourself without telling your name”.',
    bullets: [
      'Live pace (WPM) & exact filler-word breakdown (um, like, basically)',
      'Ownership phrasing ratio (“I” vs “we”) & STAR structure checklist',
      'Transcript & timing only — zero facial emotion inference',
    ],
    ctaLabel: 'Launch Live HR Voice Coach',
    href: '/interviews/hr-voice',
    cardTitle: '“Introduce yourself without telling your name.”',
    cardBadge: 'LIVE · Auto-Mic',
    cardAccent: 'from-orange-50 via-white to-emerald-50',
    metrics: [
      { k: 'Pace', v: '128 WPM', t: 'Ideal' },
      { k: 'Fillers', v: '0 found', t: 'Clean' },
      { k: 'STAR', v: '4 / 4', t: 'Strong' },
    ],
  },
  {
    id: 'gaps',
    label: 'JD Gap Intelligence',
    icon: Briefcase,
    eyebrow: 'Evidence-Based Matching',
    title: 'See exactly what a job asks for — and what proves it.',
    desc: 'Upload PDF, DOCX, or TXT job descriptions, review extracted requirements, and compare them transparently against your assessed skills, projects, experience, and certifications.',
    bullets: [
      'Four honest labels: Evidenced Match, Partial Match, Gap, and Unknown',
      'One-click 4-week preparation roadmap targeted at your top gaps',
      'Never invents company-specific interview rounds or hiring stages',
    ],
    ctaLabel: 'Analyse a Job Description',
    href: '/jobs',
    cardTitle: 'Full-Stack Engineer · Requirement Map',
    cardBadge: 'Verified Match',
    cardAccent: 'from-blue-50 via-white to-emerald-50',
    metrics: [
      { k: 'Evidenced', v: '6', t: 'Backed' },
      { k: 'Partial', v: '3', t: 'Needs Proof' },
      { k: 'Gap', v: '2', t: 'Queued' },
    ],
  },
  {
    id: 'resume',
    label: 'Truthful Resume Studio',
    icon: FileText,
    eyebrow: 'Ethical AI Editor',
    title: 'Role-specific resumes that never invent a single metric or date.',
    desc: 'Pull approved records straight from your profile, choose from 3 ATS-friendly templates, refine weak verbs with strict anti-hallucination guards, inspect the internal ATS heuristic, and export real PDF or DOCX files.',
    bullets: [
      'Bracketed placeholders instead of fabricated percentages or numbers',
      'Internal ATS heuristic clearly labelled as guidance, not a predictor',
      'One-click real .docx download and crisp print-to-PDF layout',
    ],
    ctaLabel: 'Open Resume Studio',
    href: '/resume',
    cardTitle: 'Compact ATS · Modern Technical · Classic',
    cardBadge: 'PDF + DOCX',
    cardAccent: 'from-slate-50 via-white to-blue-50',
    metrics: [
      { k: 'Templates', v: '3', t: 'Clean' },
      { k: 'Fake Facts', v: '0', t: 'Blocked' },
      { k: 'Exports', v: '2', t: 'PDF / DOCX' },
    ],
  },
] as const;

const PRINCIPLES = [
  'Evidence over unsupported self-claims',
  'Guidance over judgement',
  'Transparency in every AI result',
  'User control over personal data',
  'Continuous growth over one-time scores',
  'Zero fabricated resume experience or metrics',
];

export default function LandingPage() {
  const router = useRouter();
  const { workspace, startDemoMode } = useApp();
  const [activeTab, setActiveTab] = useState<'voice' | 'gaps' | 'resume'>('voice');

  const currentShowcase =
    SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];

  const enterSampleApp = (targetHref = '/dashboard') => {
    if (!workspace) startDemoMode();
    router.push(targetHref);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF9F6] text-[#111318] flex flex-col overflow-x-clip">
        <ScrollProgressBar />

        {/* ===================== STICKY EDITORIAL NAVBAR ===================== */}
        <header className="sticky top-0 z-40 bg-[#FAF9F6]/85 backdrop-blur-xl border-b border-slate-200/70">
          <div className="max-w-6xl mx-auto h-[68px] px-5 sm:px-8 grid grid-cols-2 md:grid-cols-3 items-center">
            <Link href="/" className="inline-flex items-center justify-self-start focus:outline-none">
              <BrandMark />
            </Link>

            <nav
              aria-label="Sections"
              className="hidden md:flex items-center justify-center gap-7 text-[13px] font-medium text-slate-600"
            >
              <a href="#showcase" className="hover:text-[#111318] transition whitespace-nowrap">
                Product
              </a>
              <a href="#workflow" className="hover:text-[#111318] transition whitespace-nowrap">
                Value Loop
              </a>
              <a href="#principles" className="hover:text-[#111318] transition whitespace-nowrap">
                Principles
              </a>
            </nav>

            <div className="flex items-center justify-self-end gap-2.5">
              {workspace ? (
                <button
                  type="button"
                  onClick={() => router.push('/dashboard')}
                  className="h-9 px-4 rounded-full bg-[#111318] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-800 transition cursor-pointer whitespace-nowrap"
                >
                  Enter App <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <>
                  <Link
                    href="/auth"
                    className="h-9 px-3.5 rounded-full text-xs font-semibold text-slate-700 hover:text-[#111318] hover:bg-slate-200/60 inline-flex items-center transition whitespace-nowrap"
                  >
                    Sign In
                  </Link>
                  <button
                    type="button"
                    onClick={() => enterSampleApp('/dashboard')}
                    className="h-9 px-4 rounded-full bg-[#111318] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-800 shadow-sm transition cursor-pointer whitespace-nowrap"
                  >
                    Launch App <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* ===================== 1. SUNLIT 3D HERO ===================== */}
        <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_right,#FFF0E3_0%,transparent_52%),radial-gradient(ellipse_at_bottom_left,#EEF3FF_0%,transparent_52%)]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6 flex flex-col items-start"
            >
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-xs text-[11px] font-semibold text-slate-700 mb-6">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Career Intelligence · Live HR Voice Coach
              </span>

              <h1 className="text-[40px] sm:text-[52px] lg:text-[58px] font-extrabold tracking-[-0.03em] leading-[1.06] text-[#111318]">
                Turn your skills into{' '}
                <span className="bg-gradient-to-r from-orange-600 via-blue-600 to-emerald-600 bg-clip-text text-transparent">
                  credible proof.
                </span>
              </h1>

              <p className="text-base sm:text-[17px] text-slate-600 leading-[1.65] max-w-[500px] mt-5">
                Hireable brings together your persistent profile, adaptive skill checks,
                job-description gap analysis, two-way voice HR coaching, and truthful
                PDF/DOCX resumes — all in one clear workspace.
              </p>

              {/* Precision-aligned CTA group */}
              <div className="flex flex-wrap items-center gap-3 mt-8">
                <button
                  type="button"
                  onClick={() => enterSampleApp('/dashboard')}
                  className="h-12 px-6 rounded-full bg-[#111318] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-slate-800 shadow-[0_10px_28px_-8px_rgba(17,19,24,0.45)] transition cursor-pointer whitespace-nowrap"
                >
                  Enter Live Demo <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  href="/auth"
                  className="h-12 px-6 rounded-full bg-white text-[#111318] text-sm font-semibold border border-slate-300/90 inline-flex items-center justify-center hover:border-slate-900 hover:bg-slate-50 transition whitespace-nowrap"
                >
                  Sign In with Google / GitHub
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-7 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  No opaque single score
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="h-4 w-4 text-orange-600" />
                  Live voice HR practice
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6"
            >
              <Hero3DStage />
            </motion.div>
          </div>

          {/* Smooth curved divider into Interactive Showcase */}
          <div className="w-full overflow-hidden leading-none">
            <svg
              viewBox="0 0 1440 56"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-9 sm:h-14 block"
              preserveAspectRatio="none"
            >
              <path
                d="M0 56V24C240 56 480 0 720 18C960 36 1200 4 1440 28V56H0Z"
                fill="#EEF3FF"
              />
            </svg>
          </div>
        </section>

        {/* ===================== 2. INTERACTIVE SHOWCASE (SOFT MIST) ===================== */}
        <section
          id="showcase"
          className="bg-gradient-to-b from-[#EEF3FF] via-[#F4F7FF] to-[#FFFFFF] py-20 lg:py-24"
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
            <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 mb-2">
                  Interactive Showcase
                </p>
                <h2 className="text-3xl sm:text-[38px] font-extrabold tracking-[-0.025em] leading-[1.14] text-[#111318]">
                  See how every feature connects cleanly.
                </h2>
              </div>

              <div className="inline-flex p-1.5 rounded-full bg-white border border-slate-200/90 shadow-xs overflow-x-auto max-w-full">
                {SHOWCASE_TABS.map((t) => {
                  const Icon = t.icon;
                  const active = t.id === activeTab;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-[#111318] text-white shadow-sm'
                          : 'text-slate-600 hover:text-[#111318]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </ScrollReveal>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentShowcase.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center"
              >
                <div className="lg:col-span-6 space-y-5">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-100/80 text-blue-700 text-[11px] font-bold">
                    {currentShowcase.eyebrow}
                  </span>
                  <h3 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#111318] leading-[1.2]">
                    {currentShowcase.title}
                  </h3>
                  <p className="text-[15px] text-slate-600 leading-[1.65]">
                    {currentShowcase.desc}
                  </p>
                  <ul className="space-y-2.5 pt-1">
                    {currentShowcase.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => enterSampleApp(currentShowcase.href)}
                      className="h-11 px-6 rounded-full bg-[#111318] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-800 shadow-sm transition cursor-pointer"
                    >
                      {currentShowcase.ctaLabel} <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <TiltCard3D
                    className={`bg-gradient-to-br ${currentShowcase.cardAccent} border border-slate-200/90 p-7 sm:p-9 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.14)]`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-7">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                        Live Preview
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white border border-slate-200/90 text-[11px] font-bold text-emerald-700 shadow-2xs">
                        {currentShowcase.cardBadge}
                      </span>
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em] leading-snug text-[#111318] mb-8">
                      {currentShowcase.cardTitle}
                    </p>
                    <div className="grid grid-cols-3 gap-3">
                      {currentShowcase.metrics.map((m) => (
                        <div
                          key={m.k}
                          className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs"
                        >
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {m.k}
                          </p>
                          <p className="text-lg font-extrabold text-[#111318] mt-1">{m.v}</p>
                          <p className="text-[11px] font-semibold text-emerald-600 mt-0.5">{m.t}</p>
                        </div>
                      ))}
                    </div>
                  </TiltCard3D>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* ===================== 3. FIVE-STEP VALUE LOOP (PURE WHITE) ===================== */}
        <section id="workflow" className="bg-white py-20 lg:py-24 border-t border-slate-100">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <ScrollReveal className="max-w-2xl mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-orange-600 mb-2">
                One Complete Value Loop
              </p>
              <h2 className="text-3xl sm:text-[38px] font-extrabold tracking-[-0.025em] leading-[1.14] text-[#111318]">
                Five connected steps from raw projects to interview readiness.
              </h2>
            </ScrollReveal>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {LOOP_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <ScrollReveal key={item.step} delay={idx * 0.06} y={24} className="h-full">
                    <button
                      type="button"
                      onClick={() => enterSampleApp(item.href)}
                      className="w-full h-full text-left cursor-pointer"
                    >
                      <TiltCard3D className="bg-[#FAF9F6] border border-slate-200/80 p-5 hover:border-slate-400 flex flex-col">
                        <div className="flex flex-col h-full">
                          <div className="flex items-center justify-between mb-4">
                            <span
                              className={`h-10 w-10 rounded-xl border flex items-center justify-center ${item.accent}`}
                            >
                              <Icon className="h-[18px] w-[18px]" />
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-400">
                              {item.step}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#111318] mb-2">{item.title}</h3>
                          <p className="text-xs text-slate-600 leading-[1.6]">{item.desc}</p>
                          <span className="mt-auto pt-5 text-xs font-semibold text-[#111318] inline-flex items-center gap-1">
                            Open module <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </TiltCard3D>
                    </button>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===================== 4. PRINCIPLES + EDITORIAL CTA (MINT-WARM WASH) ===================== */}
        <section
          id="principles"
          className="bg-[radial-gradient(ellipse_at_top_left,#E7F8F0_0%,#FAF9F6_48%,#FFF2E7_100%)] py-20 lg:py-24 border-t border-slate-200/60"
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-16">
            <ScrollReveal className="space-y-8">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700 mb-2">
                  Our Promise
                </p>
                <h2 className="text-3xl sm:text-[36px] font-extrabold tracking-[-0.025em] leading-[1.15] text-[#111318]">
                  Built on six honest principles.
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {PRINCIPLES.map((p) => (
                  <div
                    key={p}
                    className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs text-sm font-medium text-slate-800"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{p}</span>
                  </div>
                ))}
              </div>
            </ScrollReveal>

            {/* Anchored Final CTA Card */}
            <ScrollReveal>
              <div className="rounded-[32px] bg-[#111318] text-white p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-[0_32px_70px_-24px_rgba(17,19,24,0.45)] relative overflow-hidden">
                <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-orange-500/30 via-blue-500/25 to-emerald-400/25 blur-3xl" />

                <div className="space-y-2.5 max-w-xl relative">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                    Start in seconds
                  </p>
                  <h3 className="text-2xl sm:text-[34px] font-extrabold tracking-[-0.025em] leading-[1.15]">
                    Ready to turn preparation into proof?
                  </h3>
                  <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                    Explore the sample workspace instantly or sign in with Google or GitHub to build your own career identity.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0 relative">
                  <button
                    type="button"
                    onClick={() => enterSampleApp('/dashboard')}
                    className="h-12 px-6 rounded-full bg-white text-[#111318] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-slate-100 transition cursor-pointer whitespace-nowrap"
                  >
                    Enter Hireable <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => enterSampleApp('/interviews/hr-voice')}
                    className="h-12 px-6 rounded-full bg-white/10 text-white border border-white/25 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-white/20 transition cursor-pointer whitespace-nowrap"
                  >
                    <Mic className="h-4 w-4" /> Try HR Voice
                  </button>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* ===================== CLEAN FOOTER ===================== */}
        <footer className="py-8 px-5 sm:px-8 border-t border-slate-200/80 bg-[#FAF9F6]">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <BrandMark />
            <div className="flex items-center gap-6 font-medium">
              <Link href="/privacy" className="hover:text-[#111318] transition">Privacy</Link>
              <Link href="/terms" className="hover:text-[#111318] transition">Terms</Link>
              <Link href="/auth" className="hover:text-[#111318] transition">Sign In</Link>
              <span className="hidden sm:inline text-slate-400">Firebase · asia-south1</span>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
