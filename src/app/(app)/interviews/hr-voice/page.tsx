'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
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
import type { SpeechDeliveryMetrics } from '@shared/speech-analysis';
import type { AIMetadata, HRVoiceEvalOutput, InterviewSession } from '@shared/types';
import { createId } from '@/lib/utils';
import { authedFetch } from '@/lib/security/api-client';
import { InterviewRadarChart } from '@/components/charts/career-charts';

type HRTrack =
  | 'campus'
  | 'classic_hr'
  | 'behavioral_star'
  | 'conflict_teamwork'
  | 'motivation_goals'
  | 'full_hr';

function buildQuestionBanks(projectTitle?: string): Record<HRTrack, string[]> {
  const projectPrompt = projectTitle
    ? `Tell me about your project "${projectTitle}" — what problem did it solve, your stack, and what you personally built.`
    : 'Tell me about your project — what problem did it solve, your stack, and what you personally built.';

  return {
    campus: [
      'Introduce yourself without telling your name.',
      projectPrompt,
      'Why should we hire you over another fresh graduate with similar marks?',
      'What is one real skill or habit you are actively working to improve?',
      'Where do you see yourself growing over the next two years?',
    ],
    classic_hr: [
      'Introduce yourself without telling your name.',
      projectPrompt,
      'Explain your favorite technical concept to someone with zero coding background.',
      'If you could restart college from year one, what single thing would you do differently?',
      'Are you comfortable relocating or adapting to changing project requirements?',
    ],
    behavioral_star: [
      'Tell me about a time you faced a tough deadline or blocker and how you handled it.',
      'Walk me through a time your demo or code broke right before submission.',
      'Describe a mistake you made on a project and what you changed afterward.',
      'Tell me about a time you had to learn something completely new quickly.',
      'Share a situation where you prioritized multiple competing tasks successfully.',
    ],
    conflict_teamwork: [
      'Describe a disagreement you had with a teammate. How did you resolve it constructively?',
      'Tell me about a time a team member was stuck or missing a deadline. How did you respond?',
      'How do you handle receiving critical feedback on your work?',
      'Give an example of helping align people with different opinions.',
    ],
    motivation_goals: [
      'What motivates you to do your best work?',
      'What kind of work environment and mentorship help you thrive?',
      'Why do you want to join our team as an early-career candidate?',
      'How do you think about your expectations around role growth and compensation?',
    ],
    full_hr: [
      'Introduce yourself without telling your name.',
      projectPrompt,
      'Describe a difficult team challenge or conflict and the exact actions you took.',
      'Why should we hire you for this role?',
      'What is one genuine development area you are improving right now?',
      'Do you have any questions for me about the team or your first 90 days?',
    ],
  };
}

interface EvaluatedTurn {
  index: number;
  question: string;
  transcript: string;
  durationSeconds: number;
  metrics: SpeechDeliveryMetrics;
  evaluation: HRVoiceEvalOutput;
  aiMeta: AIMetadata;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export default function HRVoiceCoachPage() {
  const { workspace, updateWorkspace, syncSubcollection, toast } = useApp();

  const [phase, setPhase] = useState<'setup' | 'live' | 'summary'>('setup');
  const [track, setTrack] = useState<HRTrack>('full_hr');
  const [targetRole, setTargetRole] = useState(
    workspace?.profile.targetRoles[0] || 'Software Development Engineer'
  );
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [autoListen, setAutoListen] = useState(true);
  const [questionCount, setQuestionCount] = useState(5);
  const [questions, setQuestions] = useState<string[]>([]);
  const [qIndex, setQIndex] = useState(0);

  const [speechSupported, setSpeechSupported] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [waitingToListen, setWaitingToListen] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [hrReaction, setHrReaction] = useState<string>('');
  const [currentResult, setCurrentResult] = useState<EvaluatedTurn | null>(null);
  const [history, setHistory] = useState<EvaluatedTurn[]>([]);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoListenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoListenRef = useRef(autoListen);
  const phaseRef = useRef(phase);

  useEffect(() => {
    autoListenRef.current = autoListen;
  }, [autoListen]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      try {
        recRef.current?.stop();
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore cleanup errors
      }
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoListenTimeoutRef.current) clearTimeout(autoListenTimeoutRef.current);
    };
  }, []);

  const stopRecording = useCallback(() => {
    if (autoListenTimeoutRef.current) {
      clearTimeout(autoListenTimeoutRef.current);
      autoListenTimeoutRef.current = null;
    }
    setWaitingToListen(false);
    try {
      recRef.current?.stop();
    } catch {
      // Ignore
    }
    recRef.current = null;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
    setInterimText('');
  }, []);

  const startRecording = useCallback((preserveFeedback = false) => {
    if (recRef.current) return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      toast('Voice capture requires Chrome or Edge — you can still type your answer below.', 'info');
      return;
    }
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    setWaitingToListen(false);
    if (!preserveFeedback) setCurrentResult(null);

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-IN';

    rec.onresult = (event) => {
      let finals = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finals += res[0].transcript + ' ';
        else interim += res[0].transcript;
      }
      if (finals) {
        setTranscript((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${finals}`.trimStart());
      }
      setInterimText(interim);
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed') {
        toast('Microphone permission denied. Allow mic access in your browser bar.', 'error');
      } else if (event.error === 'audio-capture') {
        toast('No microphone detected — you can type your answer below.', 'error');
      }
      stopRecording();
    };
    rec.onend = () => {
      recRef.current = null;
      setIsRecording(false);
      setInterimText('');
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };

    try {
      rec.start();
      recRef.current = rec;
      setIsRecording(true);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      recRef.current = null;
      toast('Could not auto-start microphone — click the mic button to speak.', 'info');
    }
  }, [stopRecording, toast]);

  const speakQuestion = useCallback(
    (text: string, listenAfter = true, preserveFeedback = false) => {
      if (autoListenTimeoutRef.current) {
        clearTimeout(autoListenTimeoutRef.current);
        autoListenTimeoutRef.current = null;
      }
      stopRecording();

      const triggerAutoListen = () => {
        if (!listenAfter || !autoListenRef.current || phaseRef.current !== 'live') return;
        setWaitingToListen(true);
        // Short 180ms gap prevents mic from picking up the speaker echo tail
        autoListenTimeoutRef.current = setTimeout(() => {
          setWaitingToListen(false);
          if (phaseRef.current === 'live') startRecording(preserveFeedback);
        }, 180);
      };

      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        triggerAutoListen();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 0.98;
        utter.pitch = 1;
        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => {
          setIsSpeaking(false);
          triggerAutoListen();
        };
        utter.onerror = () => {
          setIsSpeaking(false);
          triggerAutoListen();
        };
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
        triggerAutoListen();
      }
    },
    [startRecording, stopRecording]
  );

  if (!workspace) return null;

  const startSession = () => {
    const banks = buildQuestionBanks(workspace.projects[0]?.title);
    const bank = banks[track];
    const selected = bank.slice(0, Math.min(questionCount, bank.length));
    setQuestions(selected);
    setQIndex(0);
    setHistory([]);
    setTranscript('');
    setInterimText('');
    setRecordSeconds(0);
    setHrReaction('');
    setCurrentResult(null);
    phaseRef.current = 'live';
    setPhase('live');
    if (autoSpeak && selected[0]) {
      speakQuestion(selected[0], autoListen);
    } else if (autoListen) {
      setTimeout(() => startRecording(), 180);
    }
  };

  const handleAnalyze = async () => {
    stopRecording();
    const spoken = `${transcript} ${interimText}`.trim();

    // Empty / ultra-short reply -> HR naturally says "come again" & re-opens mic
    if (spoken.length < 4) {
      const msg = "Sorry, I didn't hear anything — could you come again?";
      setHrReaction(msg);
      if (autoSpeak) speakQuestion(msg, true);
      else if (autoListen) setTimeout(() => startRecording(), 180);
      return;
    }

    // If user asked the HR to repeat the question aloud
    if (/\b(come again|repeat(?: the question)?|say that again|pardon|didn'?t hear)\b/i.test(spoken) && spoken.split(/\s+/).length <= 10) {
      const repeatMsg = `Of course! Let me repeat that: ${questions[qIndex]}`;
      setTranscript('');
      setInterimText('');
      setRecordSeconds(0);
      setHrReaction(repeatMsg);
      if (autoSpeak) speakQuestion(repeatMsg, true);
      else if (autoListen) setTimeout(() => startRecording(), 180);
      return;
    }

    setAnalyzing(true);
    try {
      const res = await authedFetch('/api/ai/interview/hr-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questions[qIndex],
          targetRole: targetRole.trim() || 'Early-Career Role',
          candidateName: workspace.profile.fullName,
          transcript: spoken,
          durationSeconds: Math.max(5, recordSeconds || Math.round(spoken.split(/\s+/).length / 2.2)),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Analysis failed.');
      const turn: EvaluatedTurn = {
        index: qIndex + 1,
        question: questions[qIndex],
        transcript: spoken,
        durationSeconds: json.metrics.durationSeconds,
        metrics: json.metrics,
        evaluation: json.evaluation,
        aiMeta: json.aiMeta,
      };
      const spokenReply: string = json.evaluation.hrSpokenReply || json.evaluation.verdict;
      const shouldRetry = Boolean(json.evaluation.shouldRetry);

      setHrReaction(spokenReply);
      if (shouldRetry) {
        // Show the HR's spoken nudge ("come again" / slipped name) and auto re-open mic
        setCurrentResult(turn);
        setHistory((prev) => [...prev.filter((h) => h.index !== turn.index), turn]);
        setTranscript('');
        setInterimText('');
        setRecordSeconds(0);
        if (autoSpeak) {
          speakQuestion(spokenReply, true, true);
        } else if (autoListen) {
          setTimeout(() => startRecording(true), 250);
        }
      } else {
        setCurrentResult(turn);
        setHistory((prev) => [...prev.filter((h) => h.index !== turn.index), turn]);
        if (autoSpeak) speakQuestion(spokenReply, false);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not evaluate answer.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRetryQuestion = () => {
    stopRecording();
    setTranscript('');
    setInterimText('');
    setRecordSeconds(0);
    setHrReaction('');
    setCurrentResult(null);
    if (autoListen) {
      setTimeout(() => startRecording(), 120);
    }
  };

  const handleNextOrFinish = () => {
    stopRecording();
    setHrReaction('');
    if (qIndex + 1 < questions.length) {
      const nextIdx = qIndex + 1;
      setQIndex(nextIdx);
      setTranscript('');
      setInterimText('');
      setRecordSeconds(0);
      setCurrentResult(null);
      if (autoSpeak) speakQuestion(questions[nextIdx], autoListen);
      else if (autoListen) setTimeout(() => startRecording(), 180);
      return;
    }

    // Save completed HR voice session into users/{uid}/interviews
    const avg = (vals: number[]) =>
      vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    const now = new Date().toISOString();
    const lastMeta = history[history.length - 1]?.aiMeta || {
      provider: 'fallback' as const,
      model: 'hr-voice-behavior-heuristic',
      promptVersion: 'hr-voice-eval@1.0.0',
      generatedAt: now,
      isFallback: true,
    };

    const session: InterviewSession = {
      id: createId('int-hr'),
      category: 'hr',
      targetRole: `${targetRole} (Live HR Voice)`,
      targetJdTitle: '',
      skills: ['Communication', 'Structured Interviewing (STAR)'],
      difficulty: 3,
      plannedQuestions: questions.length,
      status: 'completed',
      durationSeconds: history.reduce((s, h) => s + h.durationSeconds, 0),
      transcript: history.map((h) => ({
        id: createId('turn'),
        index: h.index,
        question: h.question,
        difficulty: 3,
        isFollowUp: false,
        answer: h.transcript,
        feedback: `${h.evaluation.verdict} (${h.metrics.wordsPerMinute} WPM, ${h.metrics.fillerCount} fillers)`,
        score: h.evaluation.correctnessScore,
        createdAt: now,
      })),
      overallScore: avg(history.map((h) => h.evaluation.correctnessScore)),
      dimensions: {
        technicalAccuracy: avg(history.map((h) => h.evaluation.correctnessScore)),
        relevance: avg(history.map((h) => h.evaluation.correctnessScore)),
        depth: avg(history.map((h) => h.evaluation.structureScore)),
        communicationClarity: avg(history.map((h) => h.evaluation.clarityScore)),
        answerStructure: avg(history.map((h) => h.evaluation.ownershipScore)),
      },
      strengths: Array.from(new Set(history.flatMap((h) => h.evaluation.whatWentWell))).slice(0, 4),
      weaknesses: Array.from(new Set(history.flatMap((h) => h.evaluation.behaviorSuggestions))).slice(0, 4),
      recommendations: history.map((h) => h.evaluation.deliveryTip).slice(0, 3),
      exampleStructure:
        history[0]?.evaluation.improvedOutline ||
        'STAR: Situation → Task → Action ("I") → Result (truthful outcome/lesson).',
      recommendedPractice: [
        'Repeat any question where filler words exceeded 2 or WPM went over 165.',
        'Practice "Tell me about yourself" under 60 seconds.',
      ],
      createdAt: now,
      completedAt: now,
      aiMeta: lastMeta,
    };

    updateWorkspace((p) => ({ ...p, interviews: [session, ...(p.interviews ?? [])] }));
    syncSubcollection('interviews', session);
    setPhase('summary');
    toast('HR Voice interview report saved!', 'success');
  };

  const formatTimer = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/interviews"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Mock Interviews
        </Link>
        <Badge tone={speechSupported ? 'emerald' : 'amber'}>
          {speechSupported ? 'Microphone ready' : 'Typing mode'}
        </Badge>
      </div>

      <PageHeader
        eyebrow="Live HR Voice Coach"
        title="Speak your HR answer & get behaviour coaching"
        description="Hear the question aloud, answer with your voice, and get instant feedback on correctness, speaking pace (WPM), filler words, ownership phrasing (I vs we), and STAR structure."
      />

      {phase === 'setup' && (
        <Card className="p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Target Role">
              <Input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Software Engineer / Analyst"
              />
            </Field>
            <Field label="HR Focus Track">
              <Select value={track} onChange={(e) => setTrack(e.target.value as HRTrack)}>
                <option value="full_hr">Full HR Round (Mixed + No-Name Intro &amp; Project)</option>
                <option value="classic_hr">Classic &amp; Tricky HR Curveballs</option>
                <option value="campus">Fresh Graduate / Campus Placement</option>
                <option value="behavioral_star">Behavioural Stories (STAR)</option>
                <option value="conflict_teamwork">Conflict &amp; Teamwork</option>
                <option value="motivation_goals">Motivation &amp; Career Goals</option>
              </Select>
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-center">
            <Field label="Questions">
              <Select
                value={String(questionCount)}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
              >
                <option value="3">Quick Warm-up (3 questions)</option>
                <option value="4">Focused Round (4 questions)</option>
                <option value="5">Complete HR Round (5 questions)</option>
              </Select>
            </Field>
            <div className="space-y-2 pt-3">
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                  className="h-4 w-4 accent-slate-900"
                />
                Read HR interviewer questions aloud automatically
              </label>
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoListen}
                  onChange={(e) => setAutoListen(e.target.checked)}
                  className="h-4 w-4 accent-slate-900"
                />
                Auto-turn on microphone immediately after HR finishes asking
              </label>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Responsible Coaching:</strong> Hireable analyzes only your spoken transcript and objective timing (pace, filler words, ownership phrasing, STAR cues). It <strong>never</strong> uses facial expressions or claims to detect honesty, personality, or emotion.
            </span>
          </div>

          <div className="flex justify-end">
            <Button size="lg" onClick={startSession}>
              <Mic className="h-4 w-4" /> Start Live HR Voice Session
            </Button>
          </div>
        </Card>
      )}

      {phase === 'live' && (
        <div className="space-y-5">
          <Card className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <Badge tone="slate">Question {qIndex + 1} of {questions.length}</Badge>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakQuestion(questions[qIndex])}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  {isSpeaking ? <Volume2 className="h-3.5 w-3.5 text-blue-600 animate-pulse" /> : <Play className="h-3.5 w-3.5" />}
                  {isSpeaking ? 'Speaking…' : 'Hear Question'}
                </button>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={() => {
                      window.speechSynthesis?.cancel();
                      setIsSpeaking(false);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                    aria-label="Stop speaking"
                  >
                    <VolumeX className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <ProgressBar value={(qIndex / questions.length) * 100} tone="blue" />

            <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300 mb-1.5">
                  HR Interviewer
                </p>
                <p className="text-base sm:text-lg font-bold leading-snug">
                  {questions[qIndex]}
                </p>
              </div>
              {hrReaction && (
                <div className="pt-3 border-t border-white/15 flex items-start gap-2.5 text-sm text-emerald-100">
                  <Volume2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                  <p className="italic">&ldquo;{hrReaction}&rdquo;</p>
                </div>
              )}
            </div>

            {/* Live Mic Controls */}
            {(!currentResult || currentResult.evaluation.shouldRetry) && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
                  <div className="flex items-center gap-3">
                    {isRecording ? (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="h-14 w-14 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg ring-4 ring-rose-500/20 animate-pulse cursor-pointer"
                        aria-label="Stop recording"
                      >
                        <Square className="h-5 w-5 fill-current" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startRecording(Boolean(currentResult?.evaluation.shouldRetry))}
                        className="h-14 w-14 rounded-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center shadow-lg cursor-pointer"
                        aria-label="Start speaking"
                      >
                        {speechSupported ? <Mic className="h-6 w-6" /> : <MicOff className="h-5 w-5" />}
                      </button>
                    )}
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {isSpeaking
                          ? 'HR is asking — mic will turn on automatically…'
                          : waitingToListen
                            ? 'Opening microphone…'
                            : isRecording
                              ? 'Listening live to your voice reply…'
                              : 'Press mic to resume speaking'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatTimer(recordSeconds)} recorded ·{' '}
                        {`${transcript} ${interimText}`.trim().split(/\s+/).filter(Boolean).length} words · Aim for 35–90s
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={handleRetryQuestion} disabled={!transcript && !recordSeconds}>
                      <RotateCcw className="h-3.5 w-3.5" /> Clear
                    </Button>
                    <Button loading={analyzing} onClick={handleAnalyze}>
                      <Sparkles className="h-4 w-4" /> Check Answer &amp; Behaviour
                    </Button>
                  </div>
                </div>

                {/* Live Speech-to-Text Caption Box */}
                <div
                  className={`p-4 rounded-2xl border transition min-h-[84px] ${
                    isRecording
                      ? 'bg-emerald-50/40 border-emerald-300 ring-2 ring-emerald-500/15'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-slate-500">
                      {isRecording && (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600" />
                        </span>
                      )}
                      Live Speech-to-Text
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {isRecording ? 'Converting voice live…' : 'Idle'}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-900 min-h-[24px]">
                    {transcript ? (
                      <span>{transcript} </span>
                    ) : !interimText ? (
                      <span className="text-slate-400 italic">
                        {isSpeaking
                          ? 'Wait a moment — your live spoken words will appear right here as soon as the mic turns on.'
                          : 'Start speaking and your live transcript will appear here word by word…'}
                      </span>
                    ) : null}
                    {interimText && (
                      <span className="text-blue-600 italic">{interimText}</span>
                    )}
                  </p>
                </div>

                <Field
                  label="Edit Transcript (optional — fix any misheard word or type directly)"
                >
                  <Textarea
                    rows={3}
                    value={transcript}
                    onChange={(e) => {
                      setTranscript(e.target.value);
                      setInterimText('');
                    }}
                    placeholder="Edit or type your answer here if needed…"
                  />
                </Field>
              </div>
            )}
          </Card>

          {/* Instant Voice & Behaviour Feedback Card */}
          {currentResult && (
            <Card className="p-6 space-y-5 border-blue-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge tone="neutral">Voice feedback</Badge>
                    <Badge tone={currentResult.evaluation.addressedQuestion ? 'emerald' : 'amber'}>
                      {currentResult.evaluation.addressedQuestion ? 'On topic' : 'Needs focus'}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{currentResult.evaluation.verdict}</h3>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-3xl font-extrabold text-slate-900">
                    {currentResult.evaluation.correctnessScore}%
                  </p>
                  <p className="text-[11px] text-slate-500">Correctness & Relevance</p>
                </div>
              </div>

              {/* Objective Speech Delivery Telemetry */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-400">Speaking Pace</p>
                  <p className="text-lg font-extrabold text-slate-900">{currentResult.metrics.wordsPerMinute} WPM</p>
                  <p className={`text-[10px] font-semibold ${currentResult.metrics.paceLabel === 'ideal' ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {currentResult.metrics.paceLabel === 'ideal' ? 'Ideal pace' : currentResult.metrics.paceLabel === 'too_fast' ? 'Too fast' : 'Too slow'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-400">Filler Words</p>
                  <p className="text-lg font-extrabold text-slate-900">{currentResult.metrics.fillerCount}</p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {currentResult.metrics.fillerBreakdown.length
                      ? currentResult.metrics.fillerBreakdown.slice(0, 2).map((f) => `${f.phrase} (${f.count})`).join(', ')
                      : 'Clean delivery!'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-400">Ownership (I vs We)</p>
                  <p className="text-lg font-extrabold text-slate-900">{currentResult.metrics.ownershipRatio}% I</p>
                  <p className="text-[10px] text-slate-500">
                    {currentResult.metrics.iCount} "I" · {currentResult.metrics.weCount} "we"
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-400">STAR Structure</p>
                  <div className="flex gap-1 mt-1.5">
                    {(['situation', 'task', 'action', 'result'] as const).map((k) => (
                      <span
                        key={k}
                        className={`h-6 w-6 rounded-md text-[10px] font-bold uppercase flex items-center justify-center ${
                          currentResult.metrics.starSignals[k]
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {k[0]}
                      </span>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">{currentResult.metrics.durationSeconds}s spoken</p>
                </div>
              </div>

              {/* 5-Axis Radar + Coaching Bars */}
              <div className="grid md:grid-cols-12 gap-5 items-center py-2">
                <div className="md:col-span-5">
                  <InterviewRadarChart
                    size={225}
                    dimensions={[
                      { label: 'Relevance', value: currentResult.evaluation.correctnessScore },
                      { label: 'Clarity', value: currentResult.evaluation.clarityScore },
                      { label: 'Ownership', value: currentResult.evaluation.ownershipScore },
                      { label: 'Structure', value: currentResult.evaluation.structureScore },
                      { label: 'Tone', value: currentResult.evaluation.professionalismScore },
                    ]}
                  />
                </div>
                <div className="md:col-span-7 space-y-3 text-xs">
                  {[
                    { label: 'Clarity & delivery', val: currentResult.evaluation.clarityScore },
                    { label: 'Ownership language', val: currentResult.evaluation.ownershipScore },
                    { label: 'Structure', val: currentResult.evaluation.structureScore },
                    { label: 'Professional tone', val: currentResult.evaluation.professionalismScore },
                  ].map((d) => (
                    <div key={d.label} className="space-y-1">
                      <div className="flex justify-between font-medium text-[#3b3e45]">
                        <span>{d.label}</span>
                        <span className="tabular-nums font-semibold text-[#141619]">{d.val}%</span>
                      </div>
                      <ProgressBar value={d.val} tone={d.val >= 75 ? 'emerald' : 'slate'} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/70 space-y-1.5 text-xs">
                  <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> What You Did Well
                  </p>
                  <ul className="list-disc list-inside text-emerald-900 space-y-1">
                    {currentResult.evaluation.whatWentWell.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/70 space-y-1.5 text-xs">
                  <p className="font-bold text-amber-900">Behaviour & Answering Suggestions</p>
                  <ul className="list-disc list-inside text-amber-950 space-y-1">
                    {currentResult.evaluation.behaviorSuggestions.map((b, i) => <li key={i}>{b}</li>)}
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-blue-950 space-y-1">
                <p className="font-bold">Improved Structure Outline (keep your own facts)</p>
                <p className="leading-relaxed">{currentResult.evaluation.improvedOutline}</p>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100">
                <Button variant="secondary" onClick={handleRetryQuestion}>
                  <RotateCcw className="h-4 w-4" /> Re-record This Answer
                </Button>
                <Button variant="accent" onClick={handleNextOrFinish}>
                  {qIndex + 1 < questions.length ? (
                    <>Next HR Question <ArrowRight className="h-4 w-4" /></>
                  ) : (
                    <>Finish & Save Report <CheckCircle2 className="h-4 w-4" /></>
                  )}
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {phase === 'summary' && (
        <Card className="p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <Badge tone="emerald">HR Voice Session Saved</Badge>
            <h2 className="text-2xl font-extrabold text-slate-900">Your HR Speaking Readiness Summary</h2>
            <p className="text-xs text-slate-500">
              Completed {history.length} spoken answer(s) · saved under Mock Interview History.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-2xl font-extrabold text-slate-900">
                {Math.round(history.reduce((s, h) => s + h.evaluation.correctnessScore, 0) / Math.max(1, history.length))}%
              </p>
              <p className="text-xs text-slate-500">Avg Correctness</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-2xl font-extrabold text-slate-900">
                {Math.round(history.reduce((s, h) => s + h.metrics.wordsPerMinute, 0) / Math.max(1, history.length))} WPM
              </p>
              <p className="text-xs text-slate-500">Avg Speaking Pace</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-2xl font-extrabold text-slate-900">
                {history.reduce((s, h) => s + h.metrics.fillerCount, 0)}
              </p>
              <p className="text-xs text-slate-500">Total Filler Words</p>
            </div>
          </div>
          <div className="flex justify-center gap-2">
            <Button onClick={() => setPhase('setup')}>
              <RotateCcw className="h-4 w-4" /> Practice Another HR Round
            </Button>
            <Link href="/interviews">
              <Button variant="secondary">View Interview History</Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
