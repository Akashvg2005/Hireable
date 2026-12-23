'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { BrandMark } from '@/components/layout/app-shell';
import { Hero3DStage } from '@/components/marketing/hero-3d-stage';
import { ScrollProgressBar, ScrollReveal } from '@/components/marketing/scroll-reveal';
import { InterviewRadarChart, MatchStackedBar } from '@/components/charts/career-charts';
import { useApp } from '@/components/providers/app-provider';

const EASE_CALM: [number, number, number, number] = [0.25, 0.1, 0.25, 1];

const WORKFLOW_ROWS = [
  {
    step: '01',
    title: 'Profile',
    desc: 'Keep education, internships, projects, and certifications in one structured record.',
    href: '/profile',
  },
  {
    step: '02',
    title: 'Skills & evidence',
    desc: 'Organize skills across 17 domains and attach real repositories, links, or notes.',
    href: '/skills',
  },
  {
    step: '03',
    title: 'Skill assessments',
    desc: 'Take short adaptive diagnostics that adjust difficulty as you answer.',
    href: '/assessments',
  },
  {
    step: '04',
    title: 'Job match & plan',
    desc: 'Upload any job description to see matched requirements, gaps, and a weekly study plan.',
    href: '/jobs',
  },
  {
    step: '05',
    title: 'Interviews & resume',
    desc: 'Rehearse HR answers aloud and export clean, tailored PDF or Word resumes.',
    href: '/interviews/hr-voice',
  },
];

const SHOWCASE_TABS = [
  {
    id: 'voice' as const,
    label: 'Voice interviews',
    heading: 'Rehearse HR rounds out loud, not just in your head.',
    body: 'Questions are read aloud and the microphone opens automatically. Review your live transcript, speaking pace, filler words, and whether you stayed on-prompt — including curveballs like introducing yourself without saying your name.',
    points: [
      'Pace tracking in words per minute and filler-word highlights',
      'Balance between personal “I” actions and team “we” phrasing',
      'Instant option to re-record any answer and compare clarity',
    ],
    cta: 'Open HR voice practice',
    href: '/interviews/hr-voice',
  },
  {
    id: 'jobs' as const,
    label: 'Job matching',
    heading: 'Compare real job descriptions against what you can actually back up.',
    body: 'Paste text or upload a PDF, DOCX, or TXT listing. Edit the extracted requirements first, then see every item sorted into Matched, Partial, Gap, or Needs Review — linked straight to your study plan.',
    points: [
      'Traceable links back to your projects, internships, and assessments',
      'Transferable skill notes when adjacent foundations already exist',
      'Generates a focused 4-week preparation checklist in one click',
    ],
    cta: 'Analyse a job description',
    href: '/jobs',
  },
  {
    id: 'resume' as const,
    label: 'Resume studio',
    heading: 'Clean, role-specific resumes that stick strictly to your facts.',
    body: 'Pull approved entries straight from your profile into three structured layouts. Tighten weak phrasing with optional edit suggestions, review missing job keywords, and export print-ready PDF or editable DOCX files.',
    points: [
      'Never fabricates dates, employers, metrics, or credentials',
      'Flags passive openings and missing sections before you apply',
      'Download clean .docx files or print directly to PDF',
    ],
    cta: 'Open resume studio',
    href: '/resume',
  },
];

const PRINCIPLES = [
  {
    title: 'Evidence over self-claims',
    desc: 'Listing a keyword is easy. Linking a project, assessment, or internship makes it credible.',
  },
  {
    title: 'Guidance over judgement',
    desc: 'Scores are directional signals to plan your next study session — never a final verdict.',
  },
  {
    title: 'Strict factual honesty',
    desc: 'Resume edits improve clarity and verbs without inventing achievements or numbers.',
  },
  {
    title: 'Full ownership of data',
    desc: 'Export your complete profile as JSON or permanently delete your account anytime.',
  },
];

const SAMPLE_RADAR = [
  { label: 'Relevance', value: 82 },
  { label: 'Clarity', value: 78 },
  { label: 'Ownership', value: 74 },
  { label: 'Structure', value: 80 },
  { label: 'Tone', value: 88 },
];

export default function LandingPage() {
  const router = useRouter();
  const { workspace, startDemoMode } = useApp();
  const [activeTab, setActiveTab] = useState<'voice' | 'jobs' | 'resume'>('voice');

  const current = SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];

  const openWorkspace = (href = '/dashboard') => {
    if (!workspace) startDemoMode();
    router.push(href);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#f9f9f7] text-[#141619] flex flex-col">
        <ScrollProgressBar />

        {/* Navigation */}
        <header className="sticky top-0 z-40 bg-[#f9f9f7]/90 backdrop-blur-md border-b border-[#e6e5e0]">
          <div className="max-w-6xl mx-auto h-16 px-5 sm:px-8 grid grid-cols-2 md:grid-cols-3 items-center">
            <Link href="/" className="justify-self-start focus:outline-none">
              <BrandMark />
            </Link>

            <nav
              aria-label="Primary"
              className="hidden md:flex items-center justify-center gap-7 text-[13px] font-medium text-[#52555c]"
            >
              <a href="#features" className="hover:text-[#141619] transition">
                Features
              </a>
              <a href="#workflow" className="hover:text-[#141619] transition">
                How it works
              </a>
              <a href="#principles" className="hover:text-[#141619] transition">
                Approach
              </a>
            </nav>

            <div className="flex items-center justify-self-end gap-2">
              {workspace ? (
                <button
                  type="button"
                  onClick={() => router.push('/dashboard')}
                  className="h-9 px-4 rounded-lg bg-[#141619] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#26292e] transition cursor-pointer"
                >
                  Open dashboard <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <>
                  <Link
                    href="/auth"
                    className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#3b3e45] hover:bg-[#efeee9] inline-flex items-center transition"
                  >
                    Sign in
                  </Link>
                  <button
                    type="button"
                    onClick={() => openWorkspace('/dashboard')}
                    className="h-9 px-4 rounded-lg bg-[#141619] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#26292e] transition cursor-pointer whitespace-nowrap"
                  >
                    Try demo
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="max-w-6xl w-full mx-auto px-5 sm:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_CALM }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-xs font-medium text-[#166534] tracking-wide">
                For students, graduates &amp; early-career professionals
              </p>

              <h1 className="text-[38px] sm:text-[48px] lg:text-[52px] font-semibold tracking-[-0.035em] leading-[1.08] text-[#141619]">
                Prepare for your next role with real evidence, not guesswork.
              </h1>

              <p className="text-base text-[#52555c] leading-[1.65] max-w-[490px]">
                Hireable organizes your projects, skills, and assessments into one profile —
                shows exact gaps against real job descriptions, helps you practise HR rounds
                by voice, and builds clean, honest resumes.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openWorkspace('/dashboard')}
                  className="h-11 px-5 rounded-lg bg-[#141619] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#26292e] transition cursor-pointer"
                >
                  Explore sample profile <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  href="/auth"
                  className="h-11 px-5 rounded-lg bg-white text-[#141619] border border-[#dad9d3] text-sm font-medium inline-flex items-center justify-center hover:bg-[#f4f3ef] transition"
                >
                  Create free account
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: EASE_CALM }}
              className="lg:col-span-6"
            >
              <Hero3DStage />
            </motion.div>
          </div>
        </section>

        {/* Feature Walkthrough */}
        <section id="features" className="bg-white border-t border-[#e6e5e0] py-20 lg:py-24">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
            <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-lg">
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#64676e] mb-2">
                  Inside the workspace
                </p>
                <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#141619] leading-tight">
                  Built for the real steps between college and your offer.
                </h2>
              </div>

              <div className="inline-flex border-b border-[#e6e5e0] gap-6 overflow-x-auto max-w-full">
                {SHOWCASE_TABS.map((t) => {
                  const active = t.id === activeTab;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`pb-3 text-sm font-medium whitespace-nowrap transition relative cursor-pointer ${
                        active ? 'text-[#141619]' : 'text-[#757880] hover:text-[#141619]'
                      }`}
                    >
                      {t.label}
                      {active && (
                        <motion.span
                          layoutId="landing-tab-underline"
                          className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#141619]"
                          transition={{ duration: 0.22, ease: EASE_CALM }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </ScrollReveal>

            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EASE_CALM }}
                className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center"
              >
                <div className="lg:col-span-6 space-y-5">
                  <h3 className="text-2xl font-semibold tracking-[-0.02em] text-[#141619] leading-snug">
                    {current.heading}
                  </h3>
                  <p className="text-[15px] text-[#52555c] leading-[1.65]">{current.body}</p>
                  <ul className="space-y-2.5 pt-1">
                    {current.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-sm text-[#3b3e45]">
                        <Check className="h-4 w-4 text-[#166534] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => openWorkspace(current.href)}
                      className="h-10 px-4 rounded-lg bg-[#141619] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#26292e] transition cursor-pointer"
                    >
                      {current.cta} <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="rounded-xl bg-[#f9f9f7] border border-[#e6e5e0] p-6 sm:p-8">
                    {current.id === 'voice' && (
                      <div className="space-y-5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#141619]">Speaking profile</span>
                          <span className="text-[#64676e] tabular-nums">128 WPM · 54s</span>
                        </div>
                        <InterviewRadarChart dimensions={SAMPLE_RADAR} size={230} />
                      </div>
                    )}

                    {current.id === 'jobs' && (
                      <div className="space-y-5">
                        <div>
                          <p className="text-xs font-semibold text-[#141619]">
                            Full-Stack Software Engineer
                          </p>
                          <p className="text-[11px] text-[#64676e] mt-0.5">
                            Northstar Cloud · Bengaluru (Hybrid)
                          </p>
                        </div>
                        <MatchStackedBar evidenced={6} partial={3} gap={2} />
                        <div className="space-y-2 pt-1">
                          {[
                            { name: 'TypeScript & React', note: 'Assessment + internship', status: 'Matched', cls: 'text-[#166534]' },
                            { name: 'Next.js & REST APIs', note: 'Project linked', status: 'Partial', cls: 'text-[#8a5308]' },
                            { name: 'Docker & CI/CD', note: 'Added to week 1–2 plan', status: 'Gap', cls: 'text-[#991b1b]' },
                          ].map((r) => (
                            <div
                              key={r.name}
                              className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-white border border-[#e6e5e0] text-xs"
                            >
                              <div>
                                <p className="font-medium text-[#141619]">{r.name}</p>
                                <p className="text-[11px] text-[#64676e]">{r.note}</p>
                              </div>
                              <span className={`font-semibold ${r.cls}`}>{r.status}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {current.id === 'resume' && (
                      <div className="rounded-lg bg-white border border-[#e6e5e0] p-6 space-y-4 shadow-2xs">
                        <div className="pb-3 border-b border-[#efeee9]">
                          <p className="text-base font-semibold text-[#141619]">Aarav Sharma</p>
                          <p className="text-[11px] text-[#64676e]">
                            B.Tech Computer Science · Bengaluru
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64676e]">
                            Experience
                          </p>
                          <p className="text-xs font-medium text-[#141619]">
                            Software Engineering Intern — FinPulse Labs
                          </p>
                          <ul className="text-[11px] text-[#52555c] space-y-1 list-disc list-inside leading-relaxed">
                            <li>Built responsive dashboard views in React and TypeScript.</li>
                            <li>Added request validation and pagination for internal APIs.</li>
                          </ul>
                        </div>
                        <div className="pt-2 border-t border-[#efeee9] flex items-center justify-between text-[11px] text-[#64676e]">
                          <span>Compact layout</span>
                          <span className="font-medium text-[#166534]">PDF &amp; DOCX export</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* How it works — clean numbered editorial rows */}
        <section id="workflow" className="bg-[#f9f9f7] border-t border-[#e6e5e0] py-20 lg:py-24">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <ScrollReveal className="max-w-xl mb-10">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#64676e] mb-2">
                How it works
              </p>
              <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#141619]">
                Five steps that stay in sync as you grow.
              </h2>
            </ScrollReveal>

            <div className="divide-y divide-[#e6e5e0] border-t border-b border-[#e6e5e0]">
              {WORKFLOW_ROWS.map((row, idx) => (
                <ScrollReveal key={row.step} delay={idx * 0.04} y={10}>
                  <button
                    type="button"
                    onClick={() => openWorkspace(row.href)}
                    className="w-full py-6 grid sm:grid-cols-12 gap-3 sm:gap-6 items-center text-left group cursor-pointer"
                  >
                    <span className="sm:col-span-1 text-xs font-mono text-[#757880] tabular-nums">
                      {row.step}
                    </span>
                    <span className="sm:col-span-3 text-base font-semibold text-[#141619] group-hover:text-[#166534] transition-colors">
                      {row.title}
                    </span>
                    <span className="sm:col-span-6 text-sm text-[#52555c] leading-relaxed">
                      {row.desc}
                    </span>
                    <span className="sm:col-span-2 sm:justify-self-end inline-flex items-center gap-1 text-xs font-medium text-[#141619] group-hover:translate-x-0.5 transition-transform">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Approach / Principles */}
        <section id="principles" className="bg-white border-t border-[#e6e5e0] py-20 lg:py-24">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-16">
            <ScrollReveal className="grid lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#64676e] mb-2">
                  Our approach
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#141619]">
                  Straightforward and respectful of your work.
                </h2>
              </div>
              <div className="lg:col-span-8 grid sm:grid-cols-2 gap-x-8 gap-y-7">
                {PRINCIPLES.map((p) => (
                  <div key={p.title} className="space-y-1.5 border-t border-[#e6e5e0] pt-4">
                    <h3 className="text-sm font-semibold text-[#141619]">{p.title}</h3>
                    <p className="text-sm text-[#52555c] leading-relaxed">{p.desc}</p>
                  </div>
                ))}
              </div>
            </ScrollReveal>

            {/* Quiet Anchored CTA */}
            <ScrollReveal>
              <div className="rounded-xl bg-[#141619] text-white p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1.5 max-w-lg">
                  <h3 className="text-2xl font-semibold tracking-[-0.02em]">
                    Start building your career profile today.
                  </h3>
                  <p className="text-sm text-white/70">
                    Try the sample workspace immediately, or sign in to save your own progress.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => openWorkspace('/dashboard')}
                    className="h-11 px-5 rounded-lg bg-white text-[#141619] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#f4f3ef] transition cursor-pointer"
                  >
                    Try sample profile <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link
                    href="/auth"
                    className="h-11 px-5 rounded-lg border border-white/25 text-white text-sm font-medium inline-flex items-center hover:bg-white/10 transition"
                  >
                    Sign in
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="py-8 px-5 sm:px-8 border-t border-[#e6e5e0] bg-[#f9f9f7] mt-auto">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64676e]">
            <BrandMark />
            <div className="flex items-center gap-6">
              <Link href="/privacy" className="hover:text-[#141619] transition">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-[#141619] transition">
                Terms
              </Link>
              <Link href="/auth" className="hover:text-[#141619] transition">
                Sign in
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
