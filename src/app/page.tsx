'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, MotionConfig } from 'framer-motion';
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
import { Badge, Button } from '@/components/ui/primitives';
import { useApp } from '@/components/providers/app-provider';

const LOOP_STEPS = [
  {
    icon: UserCheck,
    step: '01',
    title: 'Professional Profile',
    desc: 'Unite education, projects, internships, certs, and target roles in one persistent identity.',
    href: '/profile',
  },
  {
    icon: Layers,
    step: '02',
    title: 'Skill Catalogue',
    desc: '17 searchable domains, custom skills, prerequisite graph, and linked project evidence.',
    href: '/skills',
  },
  {
    icon: Sparkles,
    step: '03',
    title: 'Adaptive Assessment',
    desc: 'Diagnostic MCQs & descriptive prompts that adapt difficulty live — never one-shot judgement.',
    href: '/assessments',
  },
  {
    icon: Briefcase,
    step: '04',
    title: 'JD & Gap Analysis',
    desc: 'Upload any PDF/DOCX JD and classify requirements: Evidenced, Partial, Gap, or Unknown.',
    href: '/jobs',
  },
  {
    icon: Target,
    step: '05',
    title: 'Prep, Voice & Resume',
    desc: 'Weekly roadmap, Live HR Voice Coach, and truthful PDF/DOCX Resume Studio.',
    href: '/resume',
  },
];

const SHOWCASE_TABS = [
  {
    id: 'voice',
    label: 'Live HR Voice Coach',
    icon: Mic,
    eyebrow: 'Hands-Free Two-Way Voice',
    title: 'Practice tricky HR questions out loud before the real room.',
    desc: 'The HR interviewer speaks your question aloud, automatically turns on your microphone, streams live speech-to-text captions, and responds naturally — even saying “come again” or catching if you slip your name into “Introduce yourself without telling your name”.',
    bullets: [
      'Live pace (WPM) & exact filler-word breakdown (um, like, basically)',
      'Ownership phrasing ratio (“I” vs “we”) & STAR structure checklist',
      'Strict ethics: transcript & timing only — zero facial emotion inference',
    ],
    ctaLabel: 'Launch Live HR Voice Coach',
    href: '/interviews/hr-voice',
    cardTitle: '“Introduce yourself without telling your name.”',
    cardBadge: 'LIVE · Auto-Mic',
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
    title: 'See exactly what a real job description asks for — and what proves it.',
    desc: 'Upload PDF, DOCX, or TXT job descriptions, review extracted requirements, and compare them transparently against your assessed skills, projects, experience, and certifications.',
    bullets: [
      'Four clear labels: Evidenced Match, Partial Match, Gap, and Unknown',
      'One-click 4-week preparation roadmap targeted at your top gaps',
      'Never invents company-specific interview rounds or hiring stages',
    ],
    ctaLabel: 'Analyse a Job Description',
    href: '/jobs',
    cardTitle: 'Full-Stack Engineer · Requirement Map',
    cardBadge: 'Verified Match',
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
    desc: 'Pull approved records straight from your profile, pick from 3 ATS-friendly templates, refine weak verbs with strict anti-hallucination guards, inspect the internal ATS heuristic, and export real PDF or DOCX files.',
    bullets: [
      'Explicitly marks bracketed placeholders instead of fabricating numbers',
      'Internal ATS heuristic clearly labelled as guidance, not a predictor',
      'One-click real .docx download and crisp print-to-PDF layout',
    ],
    ctaLabel: 'Open Resume Studio',
    href: '/resume',
    cardTitle: 'Compact ATS · Modern Technical · Classic',
    cardBadge: 'PDF + DOCX',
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
      <div className="min-h-screen bg-[#020617] text-white flex flex-col overflow-x-clip">
        {/* Sticky Translucent Navbar */}
        <header className="sticky top-0 z-40 bg-slate-950/75 backdrop-blur-xl border-b border-white/10">
          <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-xl bg-white text-slate-950 flex items-center justify-center relative shrink-0 font-extrabold text-sm">
                H
                <span className="h-2 w-2 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5 ring-2 ring-slate-950" />
              </span>
              <span className="text-base font-bold tracking-tight text-white">Hireable</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
              <a href="#features" className="hover:text-white transition">Interactive Preview</a>
              <a href="#workflow" className="hover:text-white transition">Value Loop</a>
              <a href="#principles" className="hover:text-white transition">Principles</a>
            </nav>

            <div className="flex items-center gap-2">
              {workspace ? (
                <Button size="sm" variant="accent" onClick={() => router.push('/dashboard')}>
                  Enter App <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <>
                  <Link href="/auth">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-slate-200 hover:text-white hover:bg-white/10"
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Button size="sm" variant="accent" onClick={() => enterSampleApp('/dashboard')}>
                    Launch App
                  </Button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* ===================== 3D HERO STAGE ===================== */}
        <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 overflow-hidden">
          {/* Perspective 3D Grid Floor */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[360px] overflow-hidden opacity-30">
            <div
              className="w-[140%] -ml-[20%] h-full bg-[linear-gradient(to_right,rgba(148,163,184,0.22)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.22)_1px,transparent_1px)] [background-size:48px_48px]"
              style={{
                transform: 'perspective(650px) rotateX(68deg) translateY(60px)',
                maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent 90%)',
              }}
            />
          </div>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 relative grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 space-y-6"
            >
              <Badge tone="blue" className="bg-blue-500/15 border-blue-400/30 text-blue-200 py-1 px-3">
                <Sparkles className="h-3.5 w-3.5" /> Career Intelligence · Live HR Voice Coach
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.08]">
                Turn your skills into{' '}
                <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
                  credible career evidence.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Hireable unites your persistent profile, adaptive skill validation,
                JD gap analysis, live voice HR interview coaching, and truthful
                PDF/DOCX resumes in one transparent platform.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button size="lg" variant="accent" onClick={() => enterSampleApp('/dashboard')}>
                  Enter Live Demo <ArrowRight className="h-4 w-4" />
                </Button>
                <Link href="/auth">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                  >
                    Sign In with Google / GitHub
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Zero opaque employability score
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5 text-blue-400" />
                  Two-way voice HR practice
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <Hero3DStage />
            </motion.div>
          </div>
        </section>

        {/* ===================== INTERACTIVE PRODUCT PREVIEW ===================== */}
        <section id="features" className="bg-[#f7f8fa] text-slate-900 py-20 border-t border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
                  Interactive Showcase
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Explore what happens inside Hireable
                </h2>
              </div>

              <div className="inline-flex p-1 rounded-2xl bg-slate-200/80 border border-slate-200 overflow-x-auto max-w-full">
                {SHOWCASE_TABS.map((t) => {
                  const Icon = t.icon;
                  const active = t.id === activeTab;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                        active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <motion.div
              key={currentShowcase.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="grid lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-6 space-y-4">
                <Badge tone="blue">{currentShowcase.eyebrow}</Badge>
                <h3 className="text-2xl font-bold tracking-tight text-slate-900 leading-snug">
                  {currentShowcase.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{currentShowcase.desc}</p>
                <ul className="space-y-2 pt-1">
                  {currentShowcase.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2">
                  <Button size="lg" onClick={() => enterSampleApp(currentShowcase.href)}>
                    {currentShowcase.ctaLabel} <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <TiltCard3D className="bg-slate-950 text-white border border-slate-800 p-7 sm:p-8">
                  <div className="flex items-center justify-between gap-2 mb-6">
                    <span className="text-xs font-semibold text-slate-400">Preview</span>
                    <Badge tone="emerald" className="bg-emerald-500/15 border-emerald-400/30 text-emerald-300">
                      {currentShowcase.cardBadge}
                    </Badge>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold leading-snug text-white mb-6">
                    {currentShowcase.cardTitle}
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {currentShowcase.metrics.map((m) => (
                      <div key={m.k} className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400">{m.k}</p>
                        <p className="text-lg font-extrabold text-white mt-0.5">{m.v}</p>
                        <p className="text-[10px] text-emerald-300 font-semibold">{m.t}</p>
                      </div>
                    ))}
                  </div>
                </TiltCard3D>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ===================== 3D VALUE LOOP ===================== */}
        <section id="workflow" className="bg-white text-slate-900 py-20 border-t border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
                One Complete Value Loop
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Move seamlessly from raw projects to interview readiness
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {LOOP_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => enterSampleApp(item.href)}
                    className="text-left cursor-pointer"
                  >
                    <TiltCard3D className="bg-[#f8fafc] border border-slate-200/90 p-5 hover:border-slate-400">
                      <div className="flex flex-col gap-3 h-full">
                        <div className="flex items-center justify-between">
                          <span className="h-9 w-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-400">{item.step}</span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed flex-1">{item.desc}</p>
                        <span className="text-[11px] font-semibold text-blue-600 inline-flex items-center gap-1 pt-1">
                          Open <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </TiltCard3D>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===================== PRINCIPLES ===================== */}
        <section id="principles" className="bg-slate-950 text-white py-16 border-t border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Built on six product principles
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PRINCIPLES.map((p) => (
                <div
                  key={p}
                  className="flex items-center gap-2.5 p-4 rounded-2xl bg-white/[0.04] border border-white/10 text-sm text-slate-200"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{p}</span>
                </div>
              ))}
            </div>

            {/* Final CTA Band */}
            <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-emerald-600 p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5">
                <h3 className="text-2xl font-extrabold tracking-tight text-white">
                  Ready to build credible career evidence?
                </h3>
                <p className="text-sm text-blue-50/90 max-w-xl">
                  Enter the live app directly with the sample workspace or sign in with Google or GitHub to start your own profile.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Button
                  size="lg"
                  className="bg-white text-slate-950 hover:bg-slate-100"
                  onClick={() => enterSampleApp('/dashboard')}
                >
                  Enter Hireable <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  className="bg-slate-950/30 text-white border border-white/30 hover:bg-slate-950/50"
                  onClick={() => enterSampleApp('/interviews/hr-voice')}
                >
                  <Mic className="h-4 w-4" /> Try HR Voice
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-8 px-4 sm:px-6 border-t border-white/10 bg-slate-950 text-slate-400 mt-auto">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-white font-semibold">
              <BrandMark compact /> Hireable
            </span>
            <div className="flex items-center gap-4">
              <Link href="/privacy" className="hover:text-white transition">Privacy</Link>
              <Link href="/terms" className="hover:text-white transition">Terms</Link>
              <Link href="/auth" className="hover:text-white transition">Sign In</Link>
              <span className="hidden sm:inline text-slate-500">· Firebase (`asia-south1`)</span>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
