'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  ClipboardCheck,
  FileText,
  Layers,
  Mic,
  Target,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Button, Card, PageHeader, ProgressBar } from '@/components/ui/primitives';
import {
  AssessmentTrendChart,
  MatchStackedBar,
  SkillComparisonChart,
} from '@/components/charts/career-charts';
import { computeProfileCompleteness } from '@shared/scoring';
import { formatShortDate } from '@/lib/utils';

const LEVEL_TO_PCT: Record<string, number> = {
  beginner: 20,
  basic: 40,
  intermediate: 60,
  advanced: 80,
  expert: 95,
};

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

  const trendPoints = workspace.skillEvaluations
    .slice()
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
    .slice(-7)
    .map((ev) => ({
      id: ev.id,
      label: ev.skillName.split(' ')[0].slice(0, 8),
      sublabel: formatShortDate(ev.completedAt),
      value: ev.score,
      detail: `${ev.skillName} (${ev.estimatedLevel})`,
    }));

  const comparisonItems = workspace.userSkills
    .slice()
    .sort((a, b) => (b.latestAssessmentScore ?? -1) - (a.latestAssessmentScore ?? -1))
    .slice(0, 6)
    .map((s) => ({
      name: s.skillName,
      declared: LEVEL_TO_PCT[s.proficiency] ?? 50,
      assessed: s.latestAssessmentScore,
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${workspace.profile.fullName.split(' ')[0]}`}
        description={
          workspace.profile.targetRoles.length > 0
            ? `Targeting ${workspace.profile.targetRoles.join(' · ')}`
            : 'Keep your profile, skill evidence, and target roles up to date.'
        }
        actions={
          <>
            <Link href="/jobs">
              <Button size="sm" variant="secondary">
                <Briefcase className="h-3.5 w-3.5" /> Analyse JD
              </Button>
            </Link>
            <Link href="/assessments">
              <Button size="sm">
                <ClipboardCheck className="h-3.5 w-3.5" /> New Assessment
              </Button>
            </Link>
          </>
        }
      />

      {/* Metric Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 space-y-2.5">
          <p className="text-xs text-[#64676e]">Profile completeness</p>
          <p className="text-[28px] font-semibold tracking-[-0.03em] text-[#141619] tabular-nums">
            {completeness.percent}%
          </p>
          <ProgressBar value={completeness.percent} tone={completeness.percent >= 80 ? 'emerald' : 'slate'} />
        </Card>

        <Card className="p-5 space-y-1.5">
          <p className="text-xs text-[#64676e]">Evidenced skills</p>
          <p className="text-[28px] font-semibold tracking-[-0.03em] text-[#141619] tabular-nums">
            {evidencedCount}
            <span className="text-base font-normal text-[#8c8f96]"> / {workspace.userSkills.length}</span>
          </p>
          <p className="text-[11px] text-[#757880] tabular-nums">
            {assessedCount} assessed · {workspace.evidence.length} links
          </p>
        </Card>

        <Card className="p-5 space-y-1.5">
          <p className="text-xs text-[#64676e]">Latest role match</p>
          {latestMatch ? (
            <>
              <p className="text-[28px] font-semibold tracking-[-0.03em] text-[#166534] tabular-nums">
                {latestMatch.summary.evidencedMatch}
                <span className="text-base font-normal text-[#8c8f96]"> / {latestMatch.summary.total}</span>
              </p>
              <p className="text-[11px] text-[#757880] truncate">
                {latestMatch.summary.partialMatch} partial · {latestMatch.summary.gap} gaps
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-medium text-[#757880] pt-1">No role added</p>
              <Link href="/jobs" className="text-xs font-medium text-[#166534] hover:underline">
                Add job description →
              </Link>
            </>
          )}
        </Card>

        <Card className="p-5 space-y-2.5">
          <p className="text-xs text-[#64676e]">Study plan progress</p>
          <p className="text-[28px] font-semibold tracking-[-0.03em] text-[#141619] tabular-nums">
            {planPct}%
          </p>
          <p className="text-[11px] text-[#757880] tabular-nums">
            {planTotal > 0 ? `${planDone} of ${planTotal} tasks completed` : 'No active plan'}
          </p>
        </Card>
      </div>

      {/* Primary Charts Row */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#141619]">Assessment trend</h2>
              <p className="text-xs text-[#757880] mt-0.5">
                Hover a point to see the skill and estimated level
              </p>
            </div>
            <Link href="/assessments" className="text-xs font-medium text-[#166534] hover:underline">
              Full history →
            </Link>
          </div>
          <AssessmentTrendChart data={trendPoints} height={225} />
        </Card>

        <Card className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#141619]">Skills vs. assessments</h2>
              <p className="text-xs text-[#757880] mt-0.5">
                Compare self-declared levels with test signals
              </p>
            </div>
            <Link href="/skills" className="text-xs font-medium text-[#166534] hover:underline">
              Manage →
            </Link>
          </div>
          <SkillComparisonChart items={comparisonItems} />
        </Card>
      </div>

      {/* Role Match + Next Steps */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6 p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#141619]">
              {latestMatch ? latestMatch.jdTitle : 'Target role breakdown'}
            </h2>
            <Link href="/jobs" className="text-xs font-medium text-[#166534] hover:underline">
              View report →
            </Link>
          </div>

          {latestMatch ? (
            <div className="space-y-4">
              <MatchStackedBar
                evidenced={latestMatch.summary.evidencedMatch}
                partial={latestMatch.summary.partialMatch}
                gap={latestMatch.summary.gap}
                unknown={latestMatch.summary.unknown}
              />
              {latestMatch.priorityGaps.length > 0 && (
                <div className="pt-2 border-t border-[#efeee9] space-y-1.5">
                  <p className="text-[11px] font-medium text-[#64676e]">Top gaps to focus on</p>
                  <div className="divide-y divide-[#efeee9]">
                    {latestMatch.priorityGaps.slice(0, 3).map((gap) => (
                      <Link
                        key={gap}
                        href="/prep"
                        className="py-2 flex items-center justify-between text-xs text-[#141619] hover:text-[#166534] transition"
                      >
                        <span>{gap}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#8c8f96]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#64676e] py-4">
              Upload a job description to see matched requirements and gaps here.
            </p>
          )}
        </Card>

        <Card className="lg:col-span-6 p-6 space-y-3">
          <h2 className="text-sm font-semibold text-[#141619]">Shortcuts</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: '/interviews/hr-voice', icon: Mic, label: 'HR voice practice', sub: 'Speak & get coaching' },
              { href: '/resume', icon: FileText, label: 'Resume studio', sub: 'Edit & export PDF / DOCX' },
              { href: '/prep', icon: Target, label: 'Study plan', sub: `${planTotal - planDone} tasks left` },
              { href: '/skills', icon: Layers, label: 'Skills & evidence', sub: `${workspace.userSkills.length} tracked` },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="p-4 rounded-lg border border-[#e6e5e0] bg-[#faf9f6] hover:bg-white hover:border-[#c9c8c0] transition space-y-1.5"
                >
                  <Icon className="h-4 w-4 text-[#166534]" />
                  <p className="text-xs font-semibold text-[#141619]">{item.label}</p>
                  <p className="text-[11px] text-[#757880]">{item.sub}</p>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
