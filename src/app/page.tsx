'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import { BrandMark } from '@/components/layout/app-shell';
import { Button, Card, Badge } from '@/components/ui/primitives';
import { useApp } from '@/components/providers/app-provider';

const LOOP_STEPS = [
  {
    icon: UserCheck,
    step: '01',
    title: 'Professional Profile',
    desc: 'Build a persistent identity uniting education, projects, internships, certifications, and goals.',
  },
  {
    icon: Layers,
    step: '02',
    title: 'Skill Catalogue',
    desc: 'Track 17 skill domains with declared proficiency, linked project evidence, and prerequisites.',
  },
  {
    icon: Sparkles,
    step: '03',
    title: 'Adaptive Assessment',
    desc: 'Diagnose depth dynamically with MCQ, descriptive, and scenario prompts — never one-shot judgement.',
  },
  {
    icon: Briefcase,
    step: '04',
    title: 'JD & Gap Intelligence',
    desc: 'Upload or paste a job description to classify every requirement: Evidenced, Partial, Gap, or Unknown.',
  },
  {
    icon: Target,
    step: '05',
    title: 'Preparation & Resume',
    desc: 'Follow a targeted weekly plan, practice interviews, and export truthful ATS-oriented resumes.',
  },
];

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

  const handleTryDemo = () => {
    startDemoMode();
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between">
          <BrandMark />
          <div className="flex items-center gap-2.5">
            {workspace ? (
              <Link href="/dashboard">
                <Button size="sm">
                  Open Dashboard <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/auth">
                  <Button variant="ghost" size="sm">Sign In</Button>
                </Link>
                <Button size="sm" onClick={handleTryDemo}>
                  Try Live Demo
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 relative grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-7 space-y-6"
          >
            <Badge tone="blue" className="py-1 px-3">
              Firebase-first · Powered by Gemini AI
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Turn your skills and projects into{' '}
              <span className="text-blue-600">credible career evidence.</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              Hireable connects your persistent profile, adaptive skill validation,
              job-description gap analysis, personalised preparation plans, and truthful
              role-specific resumes in one explainable workspace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={handleTryDemo}>
                Explore with Sample Profile <ArrowRight className="h-4 w-4" />
              </Button>
              <Link href="/auth">
                <Button size="lg" variant="secondary">
                  Create Free Profile
                </Button>
              </Link>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              No opaque employability score. No fabricated metrics. Full data export & deletion control.
            </p>
          </motion.div>

          {/* Compact Value Loop Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <Card className="p-5 sm:p-6 shadow-xl shadow-slate-900/5 border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Sample Evidence Snapshot
                </span>
                <Badge tone="emerald">SDE-1 Target</Badge>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'TypeScript & React', status: 'Evidenced Match', tone: 'emerald' as const, detail: 'Assessment 82% · Internship · StudySync' },
                  { label: 'Next.js & REST APIs', status: 'Partial Match', tone: 'amber' as const, detail: 'Project built · Add adaptive assessment' },
                  { label: 'Docker & CI/CD', status: 'Priority Gap', tone: 'rose' as const, detail: 'Week 1–2 action task queued' },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{row.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{row.detail}</p>
                    </div>
                    <Badge tone={row.tone}>{row.status}</Badge>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-blue-600" />
                  PDF & DOCX Resume Studio included
                </span>
                <span className="font-semibold text-slate-900">MVP v1.2</span>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Core Workflow */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 w-full">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            One Complete Value Loop
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            From raw experience to interview readiness
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {LOOP_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="h-9 w-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-400">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Principles */}
      <section className="bg-slate-900 text-white py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-6">
            Built on six product principles
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PRINCIPLES.map((p) => (
              <div
                key={p}
                className="flex items-center gap-2.5 p-3.5 rounded-xl bg-white/5 border border-white/10 text-sm text-slate-200"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>{p}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-8 px-4 sm:px-6 border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <BrandMark compact />
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-slate-900">Privacy</Link>
            <Link href="/terms" className="hover:text-slate-900">Terms</Link>
            <span>Hireable (working name) · Firebase (`asia-south1`)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
