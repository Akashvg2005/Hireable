'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  GraduationCap,
  Sparkles,
  Target,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
} from '@/components/ui/primitives';
import { createId } from '@/lib/utils';

const QUICK_DRILLS = [
  {
    id: 'apt-1',
    track: 'aptitude' as const,
    topic: 'Quantitative & Logical Reasoning',
    questions: [
      { q: 'If a service handles 120 requests/min and traffic grows 25%, how many requests/min does it receive?', options: ['140', '145', '150', '160'], ans: 2 },
      { q: 'A team finishes a sprint in 10 days with 4 developers. Assuming linear effort, how many days for 5 developers?', options: ['6 days', '8 days', '9 days', '12 days'], ans: 1 },
      { q: 'Find the next number in the pattern: 2, 6, 12, 20, 30, ?', options: ['40', '42', '44', '46'], ans: 1 },
    ],
  },
  {
    id: 'tech-1',
    track: 'technical' as const,
    topic: 'Core CS & Backend Fundamentals',
    questions: [
      { q: 'Which ACID property ensures a crash after commit does NOT lose data?', options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], ans: 3 },
      { q: 'What is the average lookup complexity in a well-sized hash table?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], ans: 0 },
      { q: 'Which HTTP status means authenticated but lacking permission?', options: ['400', '401', '403', '404'], ans: 2 },
    ],
  },
  {
    id: 'hr-1',
    track: 'hr' as const,
    topic: 'Structured HR & Behavioral (STAR)',
    questions: [
      { q: 'What does the "A" in the STAR framework emphasize?', options: ['Ambition', 'Actions YOU specifically took', 'All team members equally', 'Assumptions'], ans: 1 },
      { q: 'When describing a past project mistake in an interview, what matters most?', options: ['Blaming requirements', 'Hiding it completely', 'Ownership, fix, and concrete lesson learned', 'Listing unrelated hobbies'], ans: 2 },
      { q: 'Which closing question is strongest for an early-career role?', options: ['No questions', 'What would success look like in the first 90 days?', 'Can I skip the onboarding?', 'How early can I leave?'], ans: 1 },
    ],
  },
];

export default function PrepPage() {
  const { workspace, updateWorkspace, syncSubcollection, toast } = useApp();
  const [activeDrillId, setActiveDrillId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [drillDone, setDrillDone] = useState(false);

  if (!workspace) return null;

  const activePlan = workspace.prepPlans[0];
  const activeDrill = QUICK_DRILLS.find((d) => d.id === activeDrillId);

  const toggleTask = (planId: string, taskId: string) => {
    const now = new Date().toISOString();
    updateWorkspace((p) => ({
      ...p,
      prepPlans: p.prepPlans.map((plan) => {
        if (plan.id !== planId) return plan;
        const nextPlan = {
          ...plan,
          updatedAt: now,
          tasks: plan.tasks.map((t) =>
            t.id === taskId
              ? { ...t, completed: !t.completed, completedAt: !t.completed ? now : undefined }
              : t
          ),
        };
        syncSubcollection('prepPlans', nextPlan);
        return nextPlan;
      }),
    }));
  };

  const completedCount = activePlan
    ? activePlan.tasks.filter((t) => t.completed).length
    : 0;
  const progress = activePlan && activePlan.tasks.length > 0
    ? Math.round((completedCount / activePlan.tasks.length) * 100)
    : 0;

  const submitDrill = () => {
    if (!activeDrill) return;
    const correct = activeDrill.questions.filter((q, idx) => answers[idx] === q.ans).length;
    const score = Math.round((correct / activeDrill.questions.length) * 100);
    const attempt = {
      id: createId('prac'),
      track: activeDrill.track,
      topic: activeDrill.topic,
      score,
      totalQuestions: activeDrill.questions.length,
      correctCount: correct,
      durationSeconds: 90,
      notes: 'Quick practice drill completed.',
      completedAt: new Date().toISOString(),
    };
    updateWorkspace((p) => ({ ...p, practiceAttempts: [attempt, ...p.practiceAttempts] }));
    syncSubcollection('practiceAttempts', attempt);
    setDrillDone(true);
    toast(`Drill completed: ${correct}/${activeDrill.questions.length} (${score}%)`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Journey 4 · Preparation & Practice Centre"
        title="Personalized roadmap & recruitment drills"
        description="Close priority job gaps week by week and sharpen aptitude, technical fundamentals, and STAR behavioral answers."
      />

      {!activePlan ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No preparation plan yet"
          description="Analyse a target job description in Jobs & Gaps and click 'Build 4-Week Prep Plan' to generate your roadmap."
        />
      ) : (
        <Card className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge tone="blue">{activePlan.durationWeeks}-Week Plan</Badge>
                <Badge tone="neutral">{activePlan.aiMeta.provider === 'gemini' ? 'Gemini AI' : 'Structured Builder'}</Badge>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{activePlan.targetRole}</h2>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl">{activePlan.overview}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-extrabold text-slate-900">{progress}%</p>
              <p className="text-xs text-slate-500">
                {completedCount}/{activePlan.tasks.length} tasks done
              </p>
            </div>
          </div>
          <ProgressBar value={progress} tone={progress === 100 ? 'emerald' : 'slate'} />

          <div className="space-y-2.5 pt-2">
            {activePlan.tasks
              .slice()
              .sort((a, b) => a.weekNumber - b.weekNumber)
              .map((task) => (
                <div
                  key={task.id}
                  className={`p-4 rounded-xl border transition ${
                    task.completed
                      ? 'bg-emerald-50/50 border-emerald-200/70'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => toggleTask(activePlan.id, task.id)}
                      aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                      className="mt-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className={`text-sm font-bold ${task.completed ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                          {task.title}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <Badge tone="neutral">Week {task.weekNumber}</Badge>
                          <Badge tone={task.priority === 'high' ? 'rose' : 'amber'}>{task.priority}</Badge>
                          <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {task.estimatedHours}h
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{task.rationale}</p>
                      {task.actionSteps.length > 0 && (
                        <ul className="mt-2 space-y-1 text-xs text-slate-500 list-disc list-inside">
                          {task.actionSteps.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Recruitment Practice Centre (MVP drills; Coding sandbox & Voice/Video in V1/V2) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-blue-600" />
              Recruitment Practice Centre
            </h2>
            <p className="text-xs text-slate-500">
              Quick aptitude, CS fundamentals, and STAR behavioral drills. Isolated coding sandbox & voice mock interviews arrive in V1/V2.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {QUICK_DRILLS.map((drill) => (
            <Card key={drill.id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <Badge tone="blue" className="mb-2 capitalize">{drill.track}</Badge>
                <h3 className="text-sm font-bold text-slate-900">{drill.topic}</h3>
                <p className="text-xs text-slate-500 mt-1">{drill.questions.length} quick diagnostic items</p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setActiveDrillId(drill.id);
                  setAnswers({});
                  setDrillDone(false);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" /> Start Drill
              </Button>
            </Card>
          ))}
        </div>

        {activeDrill && (
          <Card className="p-6 space-y-5 border-slate-900/20">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{activeDrill.topic}</h3>
              <Button variant="ghost" size="sm" onClick={() => setActiveDrillId(null)}>Close</Button>
            </div>
            <div className="space-y-4">
              {activeDrill.questions.map((item, qIdx) => (
                <div key={qIdx} className="space-y-2">
                  <p className="text-xs font-semibold text-slate-800">{qIdx + 1}. {item.q}</p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {item.options.map((opt, oIdx) => {
                      const picked = answers[qIdx] === oIdx;
                      const isCorrect = drillDone && oIdx === item.ans;
                      const isWrong = drillDone && picked && oIdx !== item.ans;
                      return (
                        <button
                          key={oIdx}
                          disabled={drillDone}
                          onClick={() => setAnswers((p) => ({ ...p, [qIdx]: oIdx }))}
                          className={`text-left px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold'
                              : isWrong
                                ? 'bg-rose-50 border-rose-400 text-rose-900'
                                : picked
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            {!drillDone && (
              <Button onClick={submitDrill}>Check Score & Save Attempt</Button>
            )}
          </Card>
        )}
      </section>
    </div>
  );
}
