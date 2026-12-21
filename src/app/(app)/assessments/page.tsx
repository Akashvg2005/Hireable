'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  History,
  Info,
  Play,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { buildQuestionsForSkill } from '@shared/question-bank';
import {
  computeAssessmentConfidence,
  declaredLevelToDifficulty,
  nextAdaptiveDifficulty,
  scoreToProficiency,
} from '@shared/scoring';
import type {
  AIMetadata,
  AssessmentResponseItem,
  Question,
  SkillEvaluation,
} from '@shared/types';
import { createId, formatDate } from '@/lib/utils';
import { authedFetch } from '@/lib/security/api-client';

export default function AssessmentsPage() {
  const { workspace, updateWorkspace, syncSubcollection, toast } = useApp();
  const [selectedSkillId, setSelectedSkillId] = useState(
    workspace?.userSkills[0]?.skillId || 'typescript'
  );
  const [phase, setPhase] = useState<'select' | 'active' | 'report'>('select');
  const [pool, setPool] = useState<Question[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [askedIds, setAskedIds] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState(2);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [descriptiveText, setDescriptiveText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [responses, setResponses] = useState<AssessmentResponseItem[]>([]);
  const [latestFeedback, setLatestFeedback] = useState<AssessmentResponseItem | null>(null);
  const [report, setReport] = useState<SkillEvaluation | null>(null);

  if (!workspace) return null;

  const targetSkill =
    workspace.userSkills.find((s) => s.skillId === selectedSkillId) || workspace.userSkills[0];

  const MAX_QUESTIONS = 4;

  const startAssessment = () => {
    if (!targetSkill) {
      toast('Add at least one skill first.', 'error');
      return;
    }
    const startDiff = declaredLevelToDifficulty(targetSkill.proficiency);
    const qs = buildQuestionsForSkill(
      targetSkill.skillId,
      targetSkill.skillName,
      targetSkill.categoryId,
      startDiff
    );
    const first = qs[0];
    setPool(qs);
    setDifficulty(startDiff);
    setCurrentQuestion(first);
    setAskedIds([first.id]);
    setResponses([]);
    setLatestFeedback(null);
    setSelectedOption(null);
    setDescriptiveText('');
    setPhase('active');
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || !targetSkill) return;
    setSubmitting(true);
    try {
      let item: AssessmentResponseItem;

      if (currentQuestion.type === 'mcq') {
        if (selectedOption === null) {
          toast('Select an option to continue.', 'error');
          setSubmitting(false);
          return;
        }
        const correct = selectedOption === currentQuestion.correctOptionIndex;
        item = {
          questionId: currentQuestion.id,
          questionType: 'mcq',
          difficulty: currentQuestion.difficulty,
          prompt: currentQuestion.prompt,
          userAnswer: currentQuestion.options?.[selectedOption] || '',
          isCorrect: correct,
          score: correct ? 100 : 0,
          feedback: currentQuestion.explanation,
          strengths: correct ? ['Correct concept identification'] : [],
          gaps: correct ? [] : ['Review this core concept'],
          aiMeta: {
            provider: 'deterministic',
            model: 'exact-key-scoring',
            promptVersion: 'mcq@1.0.0',
            generatedAt: new Date().toISOString(),
            isFallback: false,
          },
        };
      } else {
        if (descriptiveText.trim().length < 8) {
          toast('Write a brief explanation (a couple of sentences).', 'error');
          setSubmitting(false);
          return;
        }
        const res = await authedFetch('/api/ai/evaluate-answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            skillName: targetSkill.skillName,
            questionPrompt: currentQuestion.prompt,
            rubricGuidance: currentQuestion.rubricGuidance,
            rubricKeywords: currentQuestion.rubricKeywords,
            userAnswer: descriptiveText.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Evaluation failed');
        item = {
          questionId: currentQuestion.id,
          questionType: currentQuestion.type,
          difficulty: currentQuestion.difficulty,
          prompt: currentQuestion.prompt,
          userAnswer: descriptiveText.trim(),
          score: json.data.score,
          feedback: json.data.feedback,
          strengths: json.data.strengths,
          gaps: json.data.gaps,
          aiMeta: json.aiMeta as AIMetadata,
        };
      }

      setResponses((prev) => [...prev, item]);
      setLatestFeedback(item);
      setDifficulty((d) => nextAdaptiveDifficulty(d, item.score));
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to evaluate answer.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextOrFinish = () => {
    if (!targetSkill) return;
    if (responses.length >= MAX_QUESTIONS || askedIds.length >= pool.length) {
      // Compute full skill evaluation report
      const avgScore = Math.round(
        responses.reduce((s, r) => s + r.score, 0) / Math.max(1, responses.length)
      );
      const estimatedLevel = scoreToProficiency(avgScore);
      const confidence = computeAssessmentConfidence(
        responses.length,
        responses.map((r) => r.difficulty)
      );
      const strengths = Array.from(new Set(responses.flatMap((r) => r.strengths))).slice(0, 4);
      const weaknesses = Array.from(new Set(responses.flatMap((r) => r.gaps))).slice(0, 4);
      const lastMeta =
        responses.find((r) => r.aiMeta?.provider === 'gemini')?.aiMeta ||
        responses[responses.length - 1]?.aiMeta || {
          provider: 'deterministic' as const,
          model: 'adaptive-engine',
          promptVersion: 'eval@1.0.0',
          generatedAt: new Date().toISOString(),
          isFallback: false,
        };

      const evaluation: SkillEvaluation = {
        id: createId('eval'),
        skillId: targetSkill.skillId,
        skillName: targetSkill.skillName,
        targetRole: workspace.profile.targetRoles[0] || '',
        declaredLevel: targetSkill.proficiency,
        estimatedLevel,
        score: avgScore,
        confidence,
        coverageSummary: `${responses.length} adaptive question(s) across difficulty ${Math.min(
          ...responses.map((r) => r.difficulty)
        )}–${Math.max(...responses.map((r) => r.difficulty))}.`,
        strengths: strengths.length ? strengths : ['Completed diagnostic baseline'],
        weaknesses: weaknesses.length ? weaknesses : ['No major gaps detected in this sample'],
        recommendations: [
          `Pair this result with a project or repo artifact demonstrating ${targetSkill.skillName}.`,
          weaknesses.length
            ? `Review: ${weaknesses[0]}`
            : `Try a harder scenario question next time to grow confidence.`,
        ],
        responses,
        disclaimer:
          'Single assessments are a directional signal, never definitive proof of competence.',
        completedAt: new Date().toISOString(),
        aiMeta: lastMeta,
      };

      updateWorkspace((p) => ({
        ...p,
        skillEvaluations: [evaluation, ...p.skillEvaluations],
        userSkills: p.userSkills.map((s) =>
          s.skillId === targetSkill.skillId
            ? {
                ...s,
                latestAssessmentScore: avgScore,
                latestAssessedLevel: estimatedLevel,
                assessmentCount: s.assessmentCount + 1,
                updatedAt: evaluation.completedAt,
              }
            : s
        ),
      }));
      syncSubcollection('skillEvaluations', evaluation);
      setReport(evaluation);
      setPhase('report');
      toast(`Assessment saved: ${avgScore}% (${estimatedLevel})`, 'success');
      return;
    }

    // Pick next unanswered question closest to new adaptive difficulty
    const remaining = pool.filter((q) => !askedIds.includes(q.id));
    remaining.sort((a, b) => Math.abs(a.difficulty - difficulty) - Math.abs(b.difficulty - difficulty));
    const nextQ = remaining[0];
    setCurrentQuestion(nextQ);
    setAskedIds((prev) => [...prev, nextQ.id]);
    setLatestFeedback(null);
    setSelectedOption(null);
    setDescriptiveText('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Journey 2 · Adaptive Assessment Engine"
        title="Validate skills with adaptive diagnostics"
        description="Starts near your declared level, adapts difficulty after each answer, and combines deterministic MCQ scoring with rubric-based descriptive evaluation."
      />

      {phase === 'select' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Start a new skill assessment</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                4 adaptive questions · mixes objective MCQs with descriptive/scenario explanations.
              </p>
            </div>

            {workspace.userSkills.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="Declare skills first"
                description="Visit Skills & Evidence to pick skills you want to validate."
              />
            ) : (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">Choose skill to validate</label>
                  <Select
                    value={targetSkill?.skillId || ''}
                    onChange={(e) => setSelectedSkillId(e.target.value)}
                  >
                    {workspace.userSkills.map((s) => (
                      <option key={s.skillId} value={s.skillId}>
                        {s.skillName} (Declared: {s.proficiency}
                        {s.latestAssessmentScore !== undefined ? ` · Last: ${s.latestAssessmentScore}%` : ''})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70 flex gap-2.5 text-xs text-blue-900">
                  <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  <p>
                    Starting difficulty adapts to your declared level (<strong>{targetSkill?.proficiency}</strong> → Level {targetSkill ? declaredLevelToDifficulty(targetSkill.proficiency) : 2}/5). A single assessment is always a directional signal, never definitive proof of competence.
                  </p>
                </div>

                <Button size="lg" onClick={startAssessment} className="w-full sm:w-auto">
                  <Play className="h-4 w-4" /> Begin Adaptive Session
                </Button>
              </>
            )}
          </Card>

          <Card className="lg:col-span-5 p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" /> Recent Assessment History
            </h3>
            {workspace.skillEvaluations.length === 0 ? (
              <p className="text-xs text-slate-500">No completed assessments yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {workspace.skillEvaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{ev.skillName}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatDate(ev.completedAt)} · Confidence: {ev.confidence}
                      </p>
                    </div>
                    <Badge tone={ev.score >= 70 ? 'emerald' : ev.score >= 50 ? 'amber' : 'rose'}>
                      {ev.score}%
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {phase === 'active' && currentQuestion && targetSkill && (
        <Card className="max-w-3xl mx-auto p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="slate">{targetSkill.skillName}</Badge>
              <Badge tone="blue">Difficulty {currentQuestion.difficulty}/5</Badge>
              <Badge tone="neutral">{currentQuestion.type.toUpperCase()}</Badge>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Question {Math.min(responses.length + (latestFeedback ? 0 : 1), MAX_QUESTIONS)} of {MAX_QUESTIONS}
            </span>
          </div>

          <ProgressBar
            value={(responses.length / MAX_QUESTIONS) * 100}
            tone="blue"
          />

          <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
            {currentQuestion.prompt}
          </h2>

          {currentQuestion.type === 'mcq' && currentQuestion.options ? (
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const chosen = selectedOption === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={latestFeedback !== null}
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full text-left p-3.5 rounded-xl border text-sm transition cursor-pointer ${
                      chosen
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <Textarea
              rows={5}
              disabled={latestFeedback !== null}
              value={descriptiveText}
              onChange={(e) => setDescriptiveText(e.target.value)}
              placeholder="Explain clearly in your own words. Include a practical example or trade-off if helpful…"
            />
          )}

          {latestFeedback && (
            <div
              className={`p-4 rounded-xl border space-y-2 text-xs ${
                latestFeedback.score >= 70
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : latestFeedback.score >= 45
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-center justify-between">
                <strong className="text-sm">Score: {latestFeedback.score}%</strong>
                <Badge tone="neutral">
                  {latestFeedback.aiMeta?.provider === 'gemini'
                    ? 'Gemini Rubric'
                    : latestFeedback.aiMeta?.provider === 'deterministic'
                      ? 'Exact Key'
                      : 'Local Rubric Fallback'}
                </Badge>
              </div>
              <p className="leading-relaxed">{latestFeedback.feedback}</p>
              {latestFeedback.strengths.length > 0 && (
                <p><strong>Strengths:</strong> {latestFeedback.strengths.join('; ')}</p>
              )}
              {latestFeedback.gaps.length > 0 && (
                <p><strong>Focus next:</strong> {latestFeedback.gaps.join('; ')}</p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <Button variant="ghost" size="sm" onClick={() => setPhase('select')}>
              Exit Session
            </Button>
            {latestFeedback === null ? (
              <Button onClick={handleSubmitAnswer} loading={submitting}>
                Submit Answer
              </Button>
            ) : (
              <Button variant="accent" onClick={handleNextOrFinish}>
                {responses.length >= MAX_QUESTIONS || askedIds.length >= pool.length
                  ? 'View Evaluation Report'
                  : `Next Question (Adapting to L${difficulty})`}
              </Button>
            )}
          </div>
        </Card>
      )}

      {phase === 'report' && report && (
        <Card className="max-w-3xl mx-auto p-6 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Evaluation Complete
              </p>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">{report.skillName}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{report.coverageSummary}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-3xl font-extrabold text-slate-900">{report.score}%</p>
                <p className="text-xs font-semibold text-emerald-600 capitalize">
                  Est. {report.estimatedLevel}
                </p>
              </div>
              <Badge tone={report.confidence === 'high' ? 'emerald' : 'amber'}>
                {report.confidence} confidence
              </Badge>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/70 space-y-1.5">
              <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> Strengths
              </p>
              <ul className="text-xs text-emerald-800 space-y-1 list-disc list-inside">
                {report.strengths.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/70 space-y-1.5">
              <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4" /> Areas to Strengthen
              </p>
              <ul className="text-xs text-amber-900 space-y-1 list-disc list-inside">
                {report.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <strong>Transparency note:</strong> {report.disclaimer} Engine: <code className="font-mono">{report.aiMeta.model}</code> ({report.aiMeta.promptVersion}).
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPhase('select')}>
              <RotateCcw className="h-4 w-4" /> Assess Another Skill
            </Button>
            <Button variant="secondary" onClick={startAssessment}>
              Retry {report.skillName}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
