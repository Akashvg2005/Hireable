'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Play,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button, Card, PageHeader, ProgressBar } from '@/components/ui/primitives';
import { createId } from '@/lib/utils';

type PostureTrack = 'opening' | 'project' | 'technical' | 'behavioral' | 'closing';

interface TrackCoachConfig {
  id: PostureTrack;
  label: string;
  question: string;
  targetPosture: string;
  bodyTips: string[];
  targetStillness: 'steady' | 'expressive';
}

function getTracks(projectTitle?: string): TrackCoachConfig[] {
  return [
    {
      id: 'opening',
      label: 'Opening & Intro',
      question: 'Introduce yourself without telling your name.',
      targetPosture: 'Upright spine, relaxed shoulders, eyes level with the camera lens.',
      bodyTips: [
        'Sit straight with both feet flat on the floor before speaking.',
        'Keep your eyes near the camera lens rather than looking down at notes.',
        'Hold a light, natural smile during your opening greeting.',
      ],
      targetStillness: 'steady',
    },
    {
      id: 'project',
      label: 'Project Deep-Dive',
      question: projectTitle
        ? `Walk me through your project "${projectTitle}" — what problem did it solve and what did you build?`
        : 'Tell me about your project — what problem did it solve and what did you personally build?',
      targetPosture: 'Open chest, slight forward lean to show active engagement.',
      bodyTips: [
        'Lean slightly forward (just a few degrees) while describing your solution.',
        'Natural, moderate hand gestures help clarify architecture — keep them in frame.',
        'Pause upright for a second after finishing your summary.',
      ],
      targetStillness: 'expressive',
    },
    {
      id: 'technical',
      label: 'Technical Explanation',
      question: 'Explain a challenging technical problem or trade-off you handled recently.',
      targetPosture: 'Calm, centered torso with minimal side-to-side chair swiveling.',
      bodyTips: [
        'Lock your chair wheels or avoid swiveling while thinking through steps.',
        'Count key points clearly with calm pauses instead of rushing.',
        'Keep your chin level so your shoulders stay open and un-hunched.',
      ],
      targetStillness: 'steady',
    },
    {
      id: 'behavioral',
      label: 'Behavioral & Conflict',
      question: 'Tell me about a disagreement with a teammate and how you handled it.',
      targetPosture: 'Balanced, open shoulders — avoid crossing arms or shrugging tightly.',
      bodyTips: [
        'Keep arms relaxed and uncrossed while telling the story.',
        'Keep your head balanced while recalling tension — calm stillness reads composed.',
        'Give a brief, composed nod as you wrap up with the lesson learned.',
      ],
      targetStillness: 'steady',
    },
    {
      id: 'closing',
      label: 'Salary & Closing',
      question: 'What are your expectations for this role, and do you have questions for us?',
      targetPosture: 'Grounded, relaxed upright posture with steady lens framing.',
      bodyTips: [
        'Avoid shrinking back into your chair when discussing expectations.',
        'Keep hands visible or resting comfortably on the desk.',
        'Maintain calm framing while pausing for the interviewer’s reply.',
      ],
      targetStillness: 'steady',
    },
  ];
}

interface LiveMetrics {
  lighting: number;
  lightingLabel: string;
  framing: number;
  framingLabel: string;
  stillness: number;
  stillnessLabel: string;
  overall: number;
  liveHint: string;
}

const INITIAL_METRICS: LiveMetrics = {
  lighting: 0,
  lightingLabel: 'Waiting',
  framing: 0,
  framingLabel: 'Waiting',
  stillness: 0,
  stillnessLabel: 'Waiting',
  overall: 0,
  liveHint: 'Enable your camera to start live posture & framing checks.',
};

export default function PostureCoachPage() {
  const { workspace, updateWorkspace, syncSubcollection, toast } = useApp();
  const tracks = getTracks(workspace?.projects[0]?.title);

  const [trackId, setTrackId] = useState<PostureTrack>('opening');
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [practicing, setPracticing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [metrics, setMetrics] = useState<LiveMetrics>(INITIAL_METRICS);
  const [sessionSamples, setSessionSamples] = useState<number[]>([]);
  const [summarySaved, setSummarySaved] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const loopRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeTrack = tracks.find((t) => t.id === trackId) || tracks[0];

  const stopCamera = useCallback(() => {
    if (loopRef.current) {
      clearInterval(loopRef.current);
      loopRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    prevFrameRef.current = null;
    setCameraOn(false);
    setPracticing(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const analyzeFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    const w = 96;
    const h = 72;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Mirror to match user view
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(video, -w, 0, w, h);
    ctx.restore();

    const frame = ctx.getImageData(0, 0, w, h).data;
    const totalPixels = w * h;

    // 1. Lighting analysis (average luma + top-vs-bottom backlight check)
    let sumLuma = 0;
    let centerLuma = 0;
    let centerCount = 0;
    let leftEnergy = 0;
    let rightEnergy = 0;
    let topEdgeEnergy = 0;
    let motionSum = 0;

    const prev = prevFrameRef.current;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const luma = 0.299 * frame[idx] + 0.587 * frame[idx + 1] + 0.114 * frame[idx + 2];
        sumLuma += luma;

        // Upper-center face/shoulder region
        if (x >= w * 0.25 && x <= w * 0.75 && y >= h * 0.12 && y <= h * 0.65) {
          centerLuma += luma;
          centerCount += 1;
        }

        // Left/right contrast symmetry for framing estimate
        if (y >= h * 0.15 && y <= h * 0.85 && x > 0) {
          const prevXIdx = (y * w + (x - 1)) * 4;
          const prevXLuma =
            0.299 * frame[prevXIdx] + 0.587 * frame[prevXIdx + 1] + 0.114 * frame[prevXIdx + 2];
          const edge = Math.abs(luma - prevXLuma);
          if (x < w / 2) leftEnergy += edge;
          else rightEnergy += edge;
          if (y < h * 0.14) topEdgeEnergy += edge;
        }

        if (prev) {
          const d = Math.abs(luma - prev[idx / 4]);
          if (d > 14) motionSum += d;
        }
      }
    }

    // Store grayscale buffer for next motion diff
    const gray = new Uint8ClampedArray(totalPixels);
    for (let i = 0; i < totalPixels; i++) {
      const p = i * 4;
      gray[i] = Math.round(0.299 * frame[p] + 0.587 * frame[p + 1] + 0.114 * frame[p + 2]);
    }
    prevFrameRef.current = gray;

    const avgLuma = sumLuma / totalPixels;
    const faceLuma = centerCount > 0 ? centerLuma / centerCount : avgLuma;

    let lighting = 92;
    let lightingLabel = 'Well lit';
    if (faceLuma < 58) {
      lighting = Math.max(25, Math.round((faceLuma / 58) * 65));
      lightingLabel = 'Too dark';
    } else if (faceLuma > 215) {
      lighting = 58;
      lightingLabel = 'Too bright';
    } else if (avgLuma - faceLuma > 55) {
      lighting = 55;
      lightingLabel = 'Backlit';
    } else if (faceLuma < 85) {
      lighting = 74;
      lightingLabel = 'Slightly dim';
    }

    // 2. Symmetry / framing estimate
    const lrTotal = leftEnergy + rightEnergy || 1;
    const imbalance = Math.abs(leftEnergy - rightEnergy) / lrTotal;
    const tooCloseTop = topEdgeEnergy / (w * h * 0.14) > 22;
    let framing = Math.round(Math.max(35, Math.min(96, 98 - imbalance * 140 - (tooCloseTop ? 18 : 0))));
    let framingLabel = 'Centered';
    if (tooCloseTop) framingLabel = 'Step back slightly';
    else if (imbalance > 0.28) framingLabel = leftEnergy > rightEnergy ? 'Shift slightly left' : 'Shift slightly right';
    else if (imbalance > 0.16) framingLabel = 'Slightly off-center';

    // 3. Motion / Stillness composure
    const avgMotion = prev ? motionSum / totalPixels : 0;
    const isExpressive = activeTrack.targetStillness === 'expressive';
    const highThreshold = isExpressive ? 18 : 11;
    let stillness = 92;
    let stillnessLabel = 'Composed';
    if (avgMotion > highThreshold * 1.6) {
      stillness = Math.max(35, Math.round(92 - avgMotion * 2.1));
      stillnessLabel = 'High movement';
    } else if (avgMotion > highThreshold) {
      stillness = Math.max(60, Math.round(94 - avgMotion * 1.4));
      stillnessLabel = isExpressive ? 'Active gestures' : 'Slight swaying';
    } else if (prev && avgMotion < 0.8) {
      stillness = 95;
      stillnessLabel = 'Steady';
    }

    const overall = Math.round(lighting * 0.25 + framing * 0.4 + stillness * 0.35);

    let liveHint = 'Great camera framing and calm posture — keep your eyes near the lens.';
    if (lightingLabel === 'Too dark' || lightingLabel === 'Backlit') {
      liveHint = 'Face a light source or move a window in front of you for clearer presence.';
    } else if (framingLabel === 'Step back slightly') {
      liveHint = 'Move slightly back so your head and upper shoulders sit comfortably inside the frame.';
    } else if (imbalance > 0.28) {
      liveHint = `${framingLabel} to align your shoulders evenly inside the guide.`;
    } else if (stillnessLabel === 'High movement') {
      liveHint = 'Try relaxing your chair and resting your feet flat to reduce swaying.';
    }

    setMetrics({
      lighting,
      lightingLabel,
      framing,
      framingLabel,
      stillness,
      stillnessLabel,
      overall,
      liveHint,
    });
    if (practicing) {
      setSessionSamples((s) => [...s.slice(-240), overall]);
    }
  }, [activeTrack.targetStillness, practicing]);

  useEffect(() => {
    if (!cameraOn) return;
    if (loopRef.current) clearInterval(loopRef.current);
    loopRef.current = setInterval(analyzeFrame, 320);
    return () => {
      if (loopRef.current) clearInterval(loopRef.current);
    };
  }, [cameraOn, analyzeFrame]);

  const startCamera = async () => {
    setCameraError('');
    setSummarySaved(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      toast('Camera active locally in your browser — nothing is uploaded.', 'info');
    } catch {
      setCameraError(
        'Could not access your webcam. Check browser camera permissions or ensure no other app is using it.'
      );
    }
  };

  const togglePracticeTimer = () => {
    if (!cameraOn) {
      toast('Enable your camera first to start a timed posture check.', 'error');
      return;
    }
    if (practicing) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setPracticing(false);
    } else {
      setSeconds(0);
      setSessionSamples([]);
      setSummarySaved(false);
      setPracticing(true);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
  };

  const speakPrompt = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(activeTrack.question));
    } catch {
      // Ignore
    }
  };

  const saveCheckIn = () => {
    if (!workspace) return;
    const avgScore =
      sessionSamples.length > 0
        ? Math.round(sessionSamples.reduce((a, b) => a + b, 0) / sessionSamples.length)
        : metrics.overall || 75;
    const now = new Date().toISOString();
    const session = {
      id: createId('posture'),
      category: 'behavioral' as const,
      targetRole: `${activeTrack.label} (Posture & Framing)`,
      targetJdTitle: '',
      skills: ['Communication', 'Presence'],
      difficulty: 2,
      plannedQuestions: 1,
      status: 'completed' as const,
      durationSeconds: Math.max(5, seconds),
      transcript: [
        {
          id: createId('turn'),
          index: 1,
          question: activeTrack.question,
          difficulty: 2,
          isFollowUp: false,
          answer: 'Video posture & framing practice check-in (no video stored).',
          feedback: metrics.liveHint,
          score: avgScore,
          createdAt: now,
        },
      ],
      overallScore: avgScore,
      dimensions: {
        technicalAccuracy: metrics.framing || avgScore,
        relevance: metrics.lighting || avgScore,
        depth: metrics.stillness || avgScore,
        communicationClarity: avgScore,
        answerStructure: avgScore,
      },
      strengths: [
        `Lighting: ${metrics.lightingLabel}`,
        `Framing: ${metrics.framingLabel}`,
        `Composure: ${metrics.stillnessLabel}`,
      ],
      weaknesses: [metrics.liveHint],
      recommendations: activeTrack.bodyTips,
      exampleStructure: activeTrack.targetPosture,
      recommendedPractice: ['Repeat with a spoken answer inside Live HR Voice Coach.'],
      createdAt: now,
      completedAt: now,
      aiMeta: {
        provider: 'deterministic' as const,
        model: 'on-device-posture-check',
        promptVersion: 'posture@1.0.0',
        generatedAt: now,
        isFallback: false,
      },
    };
    updateWorkspace((p) => ({ ...p, interviews: [session, ...(p.interviews ?? [])] }));
    syncSubcollection('interviews', session);
    setSummarySaved(true);
    toast(`Posture check-in saved (${avgScore}%).`, 'success');
  };

  const formatTimer = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/interviews"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64676e] hover:text-[#141619]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Interviews
        </Link>
        <Badge tone={cameraOn ? 'emerald' : 'neutral'}>
          {cameraOn ? 'Camera on · Local only' : 'Camera off'}
        </Badge>
      </div>

      <PageHeader
        eyebrow="Video Practice"
        title="Posture & body language coach"
        description="Practise calm sitting posture, eye-line framing, and lighting for each interview question type. Everything runs inside your browser — video is never uploaded or stored."
      />

      {/* Question Type Selector */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tracks.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTrackId(t.id);
              setSummarySaved(false);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border whitespace-nowrap transition cursor-pointer ${
              t.id === trackId
                ? 'bg-[#141619] text-white border-[#141619]'
                : 'bg-white text-[#45484f] border-[#e6e5e0] hover:border-[#c9c8c0]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Video Stage + Overlay */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="overflow-hidden bg-[#141619] border-[#e6e5e0] relative aspect-[4/3]">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover scale-x-[-1] transition-opacity duration-300 ${
                cameraOn ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Subtle Alignment Guide Overlay */}
            {cameraOn && (
              <svg
                viewBox="0 0 640 480"
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                {/* Eye-line top third dashed guide */}
                <line
                  x1="60"
                  x2="580"
                  y1="158"
                  y2="158"
                  stroke={metrics.framing >= 75 ? '#4ade80' : '#fbbf24'}
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                  opacity="0.7"
                />
                <text
                  x="64"
                  y="148"
                  fill="#ffffff"
                  fontSize="12"
                  opacity="0.85"
                >
                  Eye-line guide
                </text>
                {/* Centered head & shoulder guide */}
                <ellipse
                  cx="320"
                  cy="170"
                  rx="68"
                  ry="88"
                  fill="none"
                  stroke={metrics.framing >= 75 ? '#4ade80' : '#ffffff'}
                  strokeWidth="2"
                  strokeDasharray="8 6"
                  opacity="0.65"
                />
                <path
                  d="M 170 480 Q 190 300 320 290 Q 450 300 470 480"
                  fill="none"
                  stroke={metrics.framing >= 75 ? '#4ade80' : '#ffffff'}
                  strokeWidth="2"
                  strokeDasharray="8 6"
                  opacity="0.5"
                />
              </svg>
            )}

            {/* Empty camera state */}
            {!cameraOn && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
                <span className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center">
                  <Camera className="h-6 w-6 text-white/80" />
                </span>
                <p className="text-sm font-semibold">Camera is turned off</p>
                <p className="text-xs text-white/70 max-w-xs leading-relaxed">
                  Your webcam stays strictly on this device. No video or images are ever sent to any server.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={startCamera}
                  className="bg-white text-[#141619] border-white hover:bg-[#f4f3ef]"
                >
                  <Camera className="h-3.5 w-3.5" /> Enable camera
                </Button>
                {cameraError && (
                  <p className="text-xs text-rose-300 max-w-sm mt-2">{cameraError}</p>
                )}
              </div>
            )}

            {/* Top Live Timer */}
            {cameraOn && (
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-white">
                <span className="px-2.5 py-1 rounded-md bg-black/55 backdrop-blur tabular-nums">
                  {practicing ? `Practising · ${formatTimer(seconds)}` : 'Preview mode'}
                </span>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-2.5 py-1 rounded-md bg-black/55 backdrop-blur hover:bg-black/75 inline-flex items-center gap-1 cursor-pointer"
                >
                  <CameraOff className="h-3 w-3" /> Stop camera
                </button>
              </div>
            )}
          </Card>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              {!cameraOn ? (
                <Button onClick={startCamera}>
                  <Camera className="h-4 w-4" /> Enable camera
                </Button>
              ) : (
                <Button
                  variant={practicing ? 'danger' : 'accent'}
                  onClick={togglePracticeTimer}
                >
                  {practicing ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" /> Stop practice
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> Start timed check
                    </>
                  )}
                </Button>
              )}
              <Button variant="secondary" onClick={speakPrompt}>
                <Volume2 className="h-4 w-4" /> Hear question
              </Button>
            </div>
            {cameraOn && (
              <Button
                variant="secondary"
                size="sm"
                onClick={saveCheckIn}
                disabled={summarySaved}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {summarySaved ? 'Saved to history' : 'Save check-in'}
              </Button>
            )}
          </div>
        </div>

        {/* Right: Question Coaching + Live Signals */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 space-y-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#64676e]">
              Active question · {activeTrack.label}
            </p>
            <p className="text-base font-semibold text-[#141619] leading-snug">
              {activeTrack.question}
            </p>
            <p className="text-xs text-[#166534] bg-[#edf7f0] border border-[#cbe6d3] rounded-lg px-3 py-2">
              <strong>Goal posture:</strong> {activeTrack.targetPosture}
            </p>
          </Card>

          <Card className="p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-[#141619]">Live posture signals</h2>
              <span className="text-lg font-semibold text-[#141619] tabular-nums">
                {cameraOn ? `${metrics.overall}%` : '—'}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              {[
                { label: 'Framing & centering', value: metrics.framing, note: metrics.framingLabel },
                { label: 'Stillness & composure', value: metrics.stillness, note: metrics.stillnessLabel },
                { label: 'Lighting clarity', value: metrics.lighting, note: metrics.lightingLabel },
              ].map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#3b3e45]">{m.label}</span>
                    <span className="text-[#64676e] tabular-nums">
                      {cameraOn ? `${m.note} · ${m.value}%` : 'Off'}
                    </span>
                  </div>
                  <ProgressBar
                    value={cameraOn ? m.value : 0}
                    tone={m.value >= 75 ? 'emerald' : m.value >= 55 ? 'amber' : 'slate'}
                  />
                </div>
              ))}
            </div>

            <p className="text-xs text-[#52555c] pt-2 border-t border-[#efeee9]">
              {metrics.liveHint}
            </p>
          </Card>

          <Card className="p-5 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64676e]">
              Tips for this question type
            </h3>
            <ul className="space-y-2 text-xs text-[#3b3e45]">
              {activeTrack.bodyTips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#166534] shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="p-3.5 rounded-lg bg-[#f4f3ef] border border-[#e6e5e0] flex items-start gap-2 text-[11px] text-[#52555c]">
            <ShieldCheck className="h-4 w-4 text-[#166534] shrink-0 mt-0.5" />
            <span>
              Focuses purely on camera framing, lighting, and sitting stillness for self-practice. Never judges personality, honesty, emotion, or hiring suitability.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
