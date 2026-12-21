'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  Layers,
  MessageSquare,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button, Card, PageHeader, ProgressBar } from '@/components/ui/primitives';
import { computeProfileCompleteness } from '@shared/scoring';
import { formatShortDate } from '@/lib/utils';

export default function DashboardPage() {
  const { workspace } = useApp();
  if (!workspace) return null;

  const completeness = computeProfileCompleteness(workspace);
  const assessedCount = workspace.userSkills.filter((s) => s.assessmentCount > 0).length;
  const evidencedCount = workspace.userSkills.filter(
    (s) => s.evidenceIds.length > 0 || (s.latestAssessmentScore ?? 0) >= 65
  ).length;
  const latestMatch = workspace.matchResults[0];
  const activePlan = workspace.prepPlans[0];
  const planDone = activePlan ? activePlan.tasks.filter((t) => t.completed).length : 0;
  const planTotal = activePlan ? activePlan.tasks.length : 0;
  const planPct = planTotal > 0 ? Math.round((planDone / planTotal) * 100) : 0;

  // Group chronological skill trend (latest 6 evaluations)
  const trendEvals = workspace.skillEvaluations
    .slice()
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
    .slice(-6);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career Dashboard"
        title={`Welcome back, ${workspace.profile.fullName.split(' ')[0]}`}
        description={
          workspace.profile.targetRoles.length > 0
            ? `Targeting ${workspace.profile.targetRoles.join(' · ')}. Every signal below is backed by transparent evidence — no opaque single employability score.`
            : 'Complete your target roles and build traceable evidence across the core Hireable loop.'
        }
        actions={
          <div className="flex gap-2">
            <Link href="/jobs">
              <Button size="sm" variant="secondary">
                <Briefcase className="h-3.5 w-3.5" /> Analyse JD
              </Button>
            </Link>
            <Link href="/assessments">
              <Button size="sm">
                <Sparkles className="h-3.5 w-3.5" /> Take Assessment
              </Button>
            </Link>
          </div>
        }
      />

      {/* Explainable KPI Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 space-y-2.5">
          <p className="text-xs font-semibold text-slate-500">Profile Completeness</p>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900">
            {completeness.percent}%
          </p>
          <ProgressBar value={completeness.percent} tone={completeness.percent >= 80 ? 'emerald' : 'slate'} />
        </Card>

        <Card className="p-5 space-y-2.5">
          <p className="text-xs font-semibold text-slate-500">Skills & Evidence Coverage</p>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900">
            {evidencedCount}
            <span className="text-base font-medium text-slate-400"> / {workspace.userSkills.length}</span>
          </p>
          <p className="text-[11px] text-slate-500">
            {assessedCount} assessed · {workspace.evidence.length} artifact(s)
          </p>
        </Card>

        <Card className="p-5 space-y-2.5">
          <p className="text-xs font-semibold text-slate-500">Target JD Evidence</p>
          {latestMatch ? (
            <>
              <p className="text-3xl font-extrabold tracking-tight text-emerald-600">
                {latestMatch.summary.evidencedMatch}
                <span className="text-base font-medium text-slate-400"> / {latestMatch.summary.total}</span>
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {latestMatch.summary.partialMatch} partial · {latestMatch.summary.gap} gap(s)
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold text-slate-400">No JD yet</p>
              <Link href="/jobs" className="text-xs font-semibold text-blue-600 hover:underline">
                Upload target JD →
              </Link>
            </>
          )}
        </Card>

        <Card className="p-5 space-y-2.5">
          <p className="text-xs font-semibold text-slate-500">Preparation Progress</p>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900">{planPct}%</p>
          <p className="text-[11px] text-slate-500">
            {planTotal > 0 ? `${planDone} of ${planTotal} plan tasks done` : 'No active plan yet'}
          </p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Skill Progress Trends */}
        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-600" />
                Assessment Trend Over Time
              </h2>
              <p className="text-xs text-slate-500">Directional signals from recent adaptive sessions</p>
            </div>
            <Link href="/assessments" className="text-xs font-semibold text-blue-600 hover:underline">
              History →
            </Link>
          </div>

          {trendEvals.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
              Complete your first adaptive assessment to see skill progress here.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 items-end h-44 pt-4">
              {trendEvals.map((ev) => (
                <div key={ev.id} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700">{ev.score}%</span>
                  <div className="w-full max-w-[44px] bg-slate-100 rounded-lg h-28 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-lg transition-all duration-500 ${
                        ev.score >= 75 ? 'bg-emerald-500' : ev.score >= 55 ? 'bg-blue-600' : 'bg-amber-500'
                      }`}
                      style={{ height: `${Math.max(10, ev.score)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-600 truncate max-w-full text-center">
                    {ev.skillName.split(' ')[0]}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    {formatShortDate(ev.completedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Priority Gaps & Recommended Next Actions */}
        <Card className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recommended Next Steps</h2>
            <Badge tone="neutral">Explainable</Badge>
          </div>

          <div className="space-y-2.5">
            {completeness.checks
              .filter((c) => !c.done)
              .slice(0, 2)
              .map((c) => (
                <Link
                  key={c.id}
                  href={c.href}
                  className="p-3 rounded-xl border border-slate-200 hover:border-slate-400 flex items-center justify-between gap-3 transition"
                >
                  <span className="text-xs font-medium text-slate-800">{c.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                </Link>
              ))}

            {latestMatch &&
              latestMatch.priorityGaps.slice(0, 3).map((gap) => (
                <Link
                  key={gap}
                  href="/prep"
                  className="p-3 rounded-xl bg-rose-50/60 border border-rose-200/70 hover:border-rose-300 flex items-center justify-between gap-3 transition"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-rose-900 truncate">Close Gap: {gap}</p>
                    <p className="text-[10px] text-rose-700 truncate">From {latestMatch.jdTitle}</p>
                  </div>
                  <Badge tone="rose">Priority</Badge>
                </Link>
              ))}

            <Link
              href="/resume"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-400 flex items-center justify-between gap-3 transition"
            >
              <span className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-600" />
                Review Resume & Internal ATS Check
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Quick Launch Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { href: '/skills', icon: Layers, title: 'Skill Catalogue', desc: `${workspace.userSkills.length} declared across 17 categories` },
          { href: '/jobs', icon: Briefcase, title: 'Job Descriptions', desc: `${workspace.jobDescriptions.length} analysed role(s)` },
          { href: '/prep', icon: Target, title: 'Prep & Practice', desc: `${workspace.practiceAttempts.length} drill(s) completed` },
          { href: '/assistant', icon: MessageSquare, title: 'Career Assistant', desc: 'Grounded strictly in your profile' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="p-5 hover:border-slate-400 transition h-full space-y-2">
                <Icon className="h-5 w-5 text-slate-900" />
                <p className="text-sm font-bold text-slate-900">{item.title}</p>
                <p className="text-xs text-slate-500">{item.desc}</p>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent Milestones */}
      {workspace.profile.onboardingCompleted && (
        <Card className="p-5 flex items-center justify-between gap-4 bg-slate-900 text-white border-slate-800">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
            <div>
              <p className="text-sm font-bold">Core Value Loop Active</p>
              <p className="text-xs text-slate-300">
                Profile → Skill Assessment → JD Analysis → Preparation Plan → Truthful Resume
              </p>
            </div>
          </div>
          <Link href="/assistant" className="hidden sm:block">
            <Button size="sm" variant="secondary">Ask Career Assistant</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}
