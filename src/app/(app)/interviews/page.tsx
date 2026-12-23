'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  Clock,
  History,
  Mic,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { MessageContent } from '@/components/assistant/message-content';
import { InterviewRadarChart } from '@/components/charts/career-charts';
import type {
  AIMetadata,
  InterviewCategory,
  InterviewSession,
  InterviewTranscriptItem,
} from '@shared/types';
import { createId, formatDate } from '@/lib/utils';
import { authedFetch } from '@/lib/security/api-client';

const CATEGORIES: Array<{ id: InterviewCategory; label: string; desc: string }> = [
  { id: 'technical', label: 'Technical', desc: 'Core CS, architecture, APIs & stack depth' },
  { id: 'coding', label: 'Coding Walkthrough', desc: 'Approach, edge cases & complexity (text)' },
  { id: 'hr', label: 'HR Round', desc: 'Intro, goals, strengths & role fit' },
  { id: 'behavioral', label: 'Behavioral (STAR)', desc: 'Teamwork, conflict, ownership & lessons' },
  { id: 'project', label: 'Project Deep-Dive', desc: 'Grounded in your own Hireable projects' },
  { id: 'full_simulation', label: 'Full Simulation', desc: 'Mixed intro, technical, coding & HR' },
];

export default function InterviewsPage() {
  const { workspace, updateWorkspace, syncSubcollection, toast } = useApp();

  const [phase, setPhase] = useState<'setup' | 'live' | 'report'>('setup');
  const [category, setCategory] = useState<InterviewCategory>('technical');
  const [targetRole, setTargetRole] = useState(
    workspace?.profile.targetRoles[0] || 'Software Development Engineer'
  );
  const [targetJdId, setTargetJdId] = useState(workspace?.jobDescriptions[0]?.id || '');
  const [difficulty, setDifficulty] = useState(3);
  const [plannedQuestions, setPlannedQuestions] = useState(5);

  const [loading, setLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [isFollowUp, setIsFollowUp] = useState(false);
  const [answerText, setAnswerText] = useState('');
  const [transcript, setTranscript] = useState<InterviewTranscriptItem[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<{ score: number; feedback: string } | null>(null);
  const [activeAiMeta, setActiveAiMeta] = useState<AIMetadata | null>(null);
  const [reportSession, setReportSession] = useState<InterviewSession | null>(null);

  useEffect(() => {
    if (phase !== 'live') return;
    const t = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  if (!workspace) return null;

  const selectedJd = workspace.jobDescriptions.find((j) => j.id === targetJdId);
  const primarySkills = workspace.userSkills.slice(0, 6).map((s) => s.skillName);
  const topProjectTitle = workspace.projects[0]?.title;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const startInterview = async () => {
    setLoading(true);
    setTranscript([]);
    setLastFeedback(null);
    setElapsedSeconds(0);
    setAnswerText('');
    try {
      const res = await authedFetch('/api/ai/interview/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          targetRole: targetRole.trim() || 'Software Engineer',
          targetJdTitle: selectedJd?.title,
          skills: primarySkills,
          difficulty,
          turnIndex: 0,
          plannedQuestions,
          topProjectTitle,
          history: [],
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not start interview.');
      setCurrentQuestion(json.data.nextQuestion);
      setIsFollowUp(Boolean(json.data.isFollowUp));
      setActiveAiMeta(json.aiMeta);
      setPhase('live');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to start interview.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const finishInterview = async (finalTranscript: InterviewTranscriptItem[]) => {
    setLoading(true);
    try {
      const res = await authedFetch('/api/ai/interview/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          targetRole: targetRole.trim() || 'Software Engineer',
          transcript: finalTranscript.map((t) => ({
            question: t.question,
            answer: t.answer,
            score: t.score,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not generate report.');
      const now = new Date().toISOString();
      const session: InterviewSession = {
        id: createId('int'),
        category,
        targetRole: targetRole.trim() || 'Software Engineer',
        targetJdTitle: selectedJd?.title || '',
        skills: primarySkills,
        difficulty,
        plannedQuestions,
        status: 'completed',
        durationSeconds: elapsedSeconds,
        transcript: finalTranscript,
        overallScore: json.data.overallScore,
        dimensions: json.data.dimensions,
        strengths: json.data.strengths,
        weaknesses: json.data.weaknesses,
        recommendations: json.data.recommendations,
        exampleStructure: json.data.exampleStructure,
        recommendedPractice: json.data.recommendedPractice,
        createdAt: now,
        completedAt: now,
        aiMeta: json.aiMeta,
      };
      updateWorkspace((p) => ({
        ...p,
        interviews: [session, ...(p.interviews ?? [])],
      }));
      syncSubcollection('interviews', session);
      setReportSession(session);
      setPhase('report');
      toast('Interview feedback report saved!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Report generation failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    const cleaned = answerText.trim();
    if (cleaned.length < 10) {
      toast('Write at least a sentence or two before submitting.', 'error');
      return;
    }
    setLoading(true);
    try {
      const turnIndex = transcript.length + 1;
      const isFinal = turnIndex >= plannedQuestions;

      const res = await authedFetch('/api/ai/interview/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          targetRole: targetRole.trim() || 'Software Engineer',
          targetJdTitle: selectedJd?.title,
          skills: primarySkills,
          difficulty,
          turnIndex,
          plannedQuestions,
          topProjectTitle,
          history: [
            ...transcript.map((t) => ({ question: t.question, answer: t.answer })),
            { question: currentQuestion, answer: cleaned },
          ],
          previousAnswer: cleaned,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not evaluate answer.');

      const entry: InterviewTranscriptItem = {
        id: createId('turn'),
        index: turnIndex,
        question: currentQuestion,
        difficulty,
        isFollowUp,
        answer: cleaned,
        feedback: json.data.previousAnswerFeedback || '',
        score: json.data.previousAnswerScore || 60,
        createdAt: new Date().toISOString(),
      };
      const updatedTranscript = [...transcript, entry];
      setTranscript(updatedTranscript);
      setLastFeedback({ score: entry.score, feedback: entry.feedback });
      setDifficulty(json.data.adjustedDifficulty || difficulty);
      setActiveAiMeta(json.aiMeta);
      setAnswerText('');

      if (isFinal) {
        await finishInterview(updatedTranscript);
      } else {
        setCurrentQuestion(json.data.nextQuestion);
        setIsFollowUp(Boolean(json.data.isFollowUp));
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Submission failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Mock Interview Studio"
        title="Practise one question at a time"
        description="Contextual follow-ups, adaptive difficulty, and structured feedback grounded in your target role, skills, and projects."
      />

      {/* Voice & Video Practice Launchers */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="h-10 w-10 rounded-lg bg-[#edf7f0] text-[#166534] border border-[#cbe6d3] flex items-center justify-center shrink-0">
              <Mic className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#141619]">Live HR Voice Coach</p>
              <p className="text-xs text-[#64676e] mt-0.5 leading-relaxed">
                Speak HR answers aloud and get feedback on pace, filler words, ownership phrasing, and structure.
              </p>
            </div>
          </div>
          <div>
            <Link href="/interviews/hr-voice">
              <Button variant="secondary" size="sm">
                <Mic className="h-3.5 w-3.5" /> Start HR voice round
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="h-10 w-10 rounded-lg bg-[#eff3f8] text-[#1e40af] border border-[#d3dfec] flex items-center justify-center shrink-0">
              <Camera className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#141619]">Video Posture &amp; Body Language</p>
              <p className="text-xs text-[#64676e] mt-0.5 leading-relaxed">
                Use your webcam locally to train upright sitting posture, framing, lighting, and stillness per question type.
              </p>
            </div>
          </div>
          <div>
            <Link href="/interviews/posture">
              <Button variant="secondary" size="sm">
                <Camera className="h-3.5 w-3.5" /> Open posture studio
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {phase === 'setup' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8 p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Configure session</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pick an interview format and target role. Questions adapt dynamically after each reply.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    category === c.id
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <p className="text-xs font-bold">{c.label}</p>
                  <p className={`text-[11px] mt-1 ${category === c.id ? 'text-slate-300' : 'text-slate-500'}`}>
                    {c.desc}
                  </p>
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Target Role">
                <Input
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Full-Stack Engineer"
                />
              </Field>
              <Field label="Tailor to JD (optional)">
                <Select value={targetJdId} onChange={(e) => setTargetJdId(e.target.value)}>
                  <option value="">General target role</option>
                  {workspace.jobDescriptions.map((j) => (
                    <option key={j.id} value={j.id}>{j.title}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Starting Difficulty">
                <Select value={String(difficulty)} onChange={(e) => setDifficulty(Number(e.target.value))}>
                  <option value="2">Foundational (Level 2/5)</option>
                  <option value="3">Intermediate (Level 3/5)</option>
                  <option value="4">Challenging (Level 4/5)</option>
                </Select>
              </Field>
              <Field label="Question Count">
                <Select
                  value={String(plannedQuestions)}
                  onChange={(e) => setPlannedQuestions(Number(e.target.value))}
                >
                  <option value="3">Quick Round (3 questions)</option>
                  <option value="5">Standard Round (5 questions)</option>
                  <option value="7">Deep Round (7 questions)</option>
                </Select>
              </Field>
            </div>

            <div className="p-3.5 rounded-lg bg-[#f9f9f7] border border-[#e6e5e0] flex items-start gap-2.5 text-xs text-[#64676e]">
              <ShieldCheck className="h-4 w-4 text-[#166534] shrink-0 mt-0.5" />
              <span>
                Written responses are reviewed strictly on clarity, relevance, structure, and depth — never personality or facial expression.
              </span>
            </div>

            <div className="flex items-center justify-end flex-wrap gap-3">
              <Button size="lg" loading={loading} onClick={startInterview}>
                <Play className="h-4 w-4" /> Start interview
              </Button>
            </div>
          </Card>

          <Card className="lg:col-span-4 p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" /> Past Sessions ({workspace.interviews?.length || 0})
            </h3>
            {(workspace.interviews?.length || 0) === 0 ? (
              <p className="text-xs text-slate-500">Complete your first mock interview to build a trackable transcript & report.</p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {workspace.interviews.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setReportSession(s);
                      setPhase('report');
                    }}
                    className="w-full text-left p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-slate-400 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate capitalize">
                        {s.category.replace('_', ' ')}
                      </span>
                      <Badge tone={s.overallScore >= 75 ? 'emerald' : 'amber'}>
                        {s.overallScore}%
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {s.targetRole} · {formatDate(s.createdAt)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {phase === 'live' && (
        <div className="max-w-3xl mx-auto space-y-4">
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge tone="slate" className="capitalize">{category.replace('_', ' ')}</Badge>
                <Badge tone="neutral">Level {difficulty}/5</Badge>
                {isFollowUp && <Badge tone="emerald">Follow-up</Badge>}
              </div>
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> {formatTimer(elapsedSeconds)} · Q{transcript.length + 1}/{plannedQuestions}
              </span>
            </div>

            <ProgressBar value={(transcript.length / plannedQuestions) * 100} tone="blue" />

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 mb-1.5 flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Interviewer
              </p>
              <MessageContent content={currentQuestion} />
            </div>

            {lastFeedback && (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-xs text-emerald-950 flex items-start justify-between gap-3">
                <p><strong>Previous reply feedback:</strong> {lastFeedback.feedback}</p>
                <Badge tone="emerald">{lastFeedback.score}%</Badge>
              </div>
            )}

            <Field label="Your Response">
              <Textarea
                rows={5}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                disabled={loading}
                placeholder="Write clearly as you would speak in an interview. Include approach, examples, trade-offs, or STAR structure…"
              />
            </Field>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (transcript.length > 0) void finishInterview(transcript);
                  else setPhase('setup');
                }}
              >
                {transcript.length > 0 ? 'End & Score Now' : 'Cancel'}
              </Button>
              <Button onClick={submitAnswer} loading={loading}>
                <Send className="h-4 w-4" />
                {transcript.length + 1 >= plannedQuestions ? 'Finish & View Report' : 'Submit Answer'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {phase === 'report' && reportSession && (
        <div className="max-w-4xl mx-auto space-y-5">
          <Card className="p-6 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone="neutral" className="capitalize">{reportSession.category.replace('_', ' ')}</Badge>
                  <Badge tone="emerald">Completed</Badge>
                </div>
                <h2 className="text-xl font-bold text-slate-900">{reportSession.targetRole} — Feedback Report</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {reportSession.transcript.length} question(s) · {formatTimer(reportSession.durationSeconds)} · {formatDate(reportSession.createdAt)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-extrabold text-slate-900">{reportSession.overallScore}%</p>
                <p className="text-xs font-medium text-slate-500">Directional practice signal</p>
              </div>
            </div>

            {reportSession.dimensions && (
              <div className="grid md:grid-cols-12 gap-6 items-center py-2">
                <div className="md:col-span-5">
                  <InterviewRadarChart
                    dimensions={[
                      { label: 'Accuracy', value: reportSession.dimensions.technicalAccuracy },
                      { label: 'Relevance', value: reportSession.dimensions.relevance },
                      { label: 'Depth', value: reportSession.dimensions.depth },
                      { label: 'Clarity', value: reportSession.dimensions.communicationClarity },
                      { label: 'Structure', value: reportSession.dimensions.answerStructure },
                    ]}
                  />
                </div>
                <div className="md:col-span-7 space-y-3">
                  {[
                    { label: 'Technical accuracy', val: reportSession.dimensions.technicalAccuracy },
                    { label: 'Relevance', val: reportSession.dimensions.relevance },
                    { label: 'Depth', val: reportSession.dimensions.depth },
                    { label: 'Communication clarity', val: reportSession.dimensions.communicationClarity },
                    { label: 'Answer structure', val: reportSession.dimensions.answerStructure },
                  ].map((d) => (
                    <div key={d.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#45484f] font-medium">{d.label}</span>
                        <span className="font-semibold text-[#141619] tabular-nums">{d.val}%</span>
                      </div>
                      <ProgressBar value={d.val} tone={d.val >= 75 ? 'emerald' : 'slate'} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/70 space-y-1.5">
                <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Strengths
                </p>
                <ul className="text-xs text-emerald-900 space-y-1 list-disc list-inside">
                  {reportSession.strengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/70 space-y-1.5">
                <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4" /> Improvement Areas
                </p>
                <ul className="text-xs text-amber-900 space-y-1 list-disc list-inside">
                  {reportSession.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            </div>

            {reportSession.exampleStructure && (
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-blue-950 space-y-1">
                <p className="font-bold">Example Answer Structure</p>
                <p className="leading-relaxed">{reportSession.exampleStructure}</p>
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Full Transcript</h3>
              {reportSession.transcript.map((item) => (
                <div key={item.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-slate-900">Q{item.index}: {item.question}</p>
                    <Badge tone={item.score >= 70 ? 'emerald' : 'amber'}>{item.score}%</Badge>
                  </div>
                  <p className="text-slate-700 bg-white p-3 rounded-lg border border-slate-200/70 whitespace-pre-wrap">
                    {item.answer}
                  </p>
                  {item.feedback && (
                    <p className="text-slate-600"><strong>Feedback:</strong> {item.feedback}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setPhase('setup')}>
                <RotateCcw className="h-4 w-4" /> Start Another Interview
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
