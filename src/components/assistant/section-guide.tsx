'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface SectionGuideItem {
  key: string;
  title: string;
  intro: string;
  steps: string[];
}

const SECTION_GUIDES: Array<{ match: (p: string) => boolean; guide: SectionGuideItem }> = [
  {
    match: (p) => p === '/dashboard',
    guide: {
      key: 'dashboard',
      title: 'Welcome to your Overview!',
      intro: 'This is your home base — it tracks how ready you are for your target roles at a glance.',
      steps: [
        'Check your profile completeness and evidenced skills along the top row.',
        'Hover over the Assessment Trend chart to inspect past skill scores.',
        'Click any gap or shortcut card to jump straight into practice or resume edits.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/profile'),
    guide: {
      key: 'profile',
      title: 'Build your master Profile',
      intro: 'Everything you add here powers job matching and auto-fills your resumes.',
      steps: [
        'Fill in your headline, summary, and target roles under Personal & Goals.',
        'Add education, internships, projects, and certifications in their tabs.',
        'Reorder or hide sections anytime, or export a full copy as JSON.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/skills'),
    guide: {
      key: 'skills',
      title: 'Turn skills into proof',
      intro: 'Pick skills you know and link real evidence so employers trust them.',
      steps: [
        'Search 17 categories below or add your own custom skill.',
        'Set your level, years of experience, and attach project links with “+ Evidence”.',
        'Click “Graph” on any skill to see prerequisites and related topics.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/assessments'),
    guide: {
      key: 'assessments',
      title: 'Quick adaptive skill checks',
      intro: 'Test your actual depth — questions get harder or easier based on your answers.',
      steps: [
        'Pick any skill from your profile and start a 4-question session.',
        'Answer multiple-choice and short explanation prompts honestly.',
        'Review strengths, gaps, and retake later to watch your trend climb.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/jobs'),
    guide: {
      key: 'jobs',
      title: 'Match real Job Descriptions',
      intro: 'See which requirements you already back up — and which gaps to close first.',
      steps: [
        'Paste a job listing or upload a PDF, DOCX, or TXT file.',
        'Review and edit the extracted requirements before running the match.',
        'Click “Build 4-Week Prep Plan” to turn gaps into a weekly checklist.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/prep'),
    guide: {
      key: 'prep',
      title: 'Your weekly Study Plan',
      intro: 'A focused roadmap plus quick drills for aptitude, CS basics, and HR answers.',
      steps: [
        'Check off tasks week by week to track steady progress.',
        'Use the practice sets below for quick warm-ups before interviews.',
        'Pair this with Mock Interviews to practise speaking your answers aloud.',
      ],
    },
  },
  {
    match: (p) => p === '/interviews/posture',
    guide: {
      key: 'posture',
      title: 'Posture & Body Language Studio!',
      intro: 'Practise sitting upright, steady framing, and relaxed presence for each question type.',
      steps: [
        'Pick a question category and click “Enable Camera” (stays 100% on your device).',
        'Align your eyes near the dashed top line and relax your shoulders inside the frame.',
        'Watch live framing, lighting, and stillness tips — then save a check-in.',
      ],
    },
  },
  {
    match: (p) => p === '/interviews/hr-voice',
    guide: {
      key: 'hr-voice',
      title: 'Live HR Voice Coach!',
      intro: 'Hear real HR questions aloud and practise speaking your answer hands-free.',
      steps: [
        'Choose a track (try “Classic & Tricky HR Curveballs”!) and start.',
        'Your mic turns on right after the question — watch your words appear live.',
        'Get instant feedback on pace, filler words, “I vs we”, and retry anytime.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/interviews'),
    guide: {
      key: 'interviews',
      title: 'Mock Interview Studio',
      intro: 'Practise written, spoken HR, or video posture rounds at your own pace.',
      steps: [
        'Choose the Video Posture Coach for body language or HR Voice for speaking.',
        'Or configure a full written mock round tailored to a target job description.',
        'Review your 5-axis radar chart and full transcript after every session.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/resume'),
    guide: {
      key: 'resume',
      title: 'Craft honest, clean Resumes',
      intro: 'Build role-specific resumes straight from your profile with zero made-up facts.',
      steps: [
        'Pick a template and choose a target job description to compare keywords.',
        'Use “Ethical Rewrite” to sharpen passive bullets without inventing numbers.',
        'Export print-ready PDF or download an editable Word (.docx) file.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/assistant'),
    guide: {
      key: 'assistant',
      title: 'Your personal Q&A corner',
      intro: 'Ask doubts about your profile, job gaps, interview answers, or CS topics.',
      steps: [
        'Tap a quick prompt or type any question in your own words.',
        'Follow-up chips help you dive deeper right after each reply.',
        'Copy useful answers or clear the chat anytime from the top bar.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/settings'),
    guide: {
      key: 'settings',
      title: 'Accounts & Privacy',
      intro: 'Link your profiles, tune reminders, and stay in complete control of your data.',
      steps: [
        'Connect Google, GitHub (import public repos), LinkedIn, or your portfolio.',
        'Toggle analysis and reminder preferences to match how you work.',
        'Export your complete data as JSON or delete your account whenever you want.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/onboarding'),
    guide: {
      key: 'onboarding',
      title: 'Quick 5-step setup!',
      intro: 'Give Hireable the basics once so every tool feels tailored to you.',
      steps: [
        'Enter your headline, degree, and career stage.',
        'Select starter skills you have worked with.',
        'Add target roles so job matching and resumes start ready to go.',
      ],
    },
  },
];

const SEEN_STORAGE_KEY = 'hireable.sectionGuide.seen.v1';

/**
 * Original friendly comic mentor SVG styled with Hireable's navy + teal logo palette.
 */
function ComicMascot({ size = 54 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Badge circle */}
      <circle cx="40" cy="40" r="36" fill="#EFF6F5" stroke="#141619" strokeWidth="2.8" />
      {/* Little teal sparkle matching the Hireable logo */}
      <path
        d="M64 13L66 19L72 21L66 23L64 29L62 23L56 21L62 19L64 13Z"
        fill="#0D9488"
        stroke="#141619"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Head / Body */}
      <path
        d="M21 66C21 53 29 47 40 47C51 47 59 53 59 66"
        fill="#1E3A8A"
        stroke="#141619"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Teal collar stripe */}
      <path d="M33 48L40 56L47 48" fill="#0D9488" stroke="#141619" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Face */}
      <circle cx="40" cy="34" r="16" fill="#FFFFFF" stroke="#141619" strokeWidth="2.6" />
      {/* Hair tuft */}
      <path
        d="M28 23C32 16 45 15 51 22"
        stroke="#1E3A8A"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Expressive eyes */}
      <circle cx="34.5" cy="33" r="2.3" fill="#141619" />
      <circle cx="45.5" cy="33" r="2.3" fill="#141619" />
      <circle cx="35.3" cy="32.2" r="0.8" fill="#FFFFFF" />
      <circle cx="46.3" cy="32.2" r="0.8" fill="#FFFFFF" />
      {/* Warm smile */}
      <path
        d="M34 39.5C36 42.5 44 42.5 46 39.5"
        stroke="#141619"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Rosy cheeks */}
      <circle cx="29.5" cy="37.5" r="2.2" fill="#99F6E4" opacity="0.85" />
      <circle cx="50.5" cy="37.5" r="2.2" fill="#99F6E4" opacity="0.85" />
    </svg>
  );
}

function readSeenKeys(): string[] {
  try {
    const raw = window.localStorage.getItem(SEEN_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function markSeenKey(key: string) {
  try {
    const current = new Set(readSeenKeys());
    current.add(key);
    window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(Array.from(current)));
  } catch {
    // Ignore storage errors
  }
}

export function SectionGuide() {
  const pathname = usePathname();
  const matched = SECTION_GUIDES.find((entry) => entry.match(pathname));
  const guide = matched?.guide;

  const [open, setOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0); // 0 = intro, 1..n = tips

  useEffect(() => {
    if (!guide) return;
    setStepIdx(0);
    const seen = readSeenKeys();
    if (!seen.includes(guide.key)) {
      const t = setTimeout(() => setOpen(true), 350);
      return () => clearTimeout(t);
    } else {
      setOpen(false);
    }
  }, [guide?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!guide) return null;

  const totalSlides = guide.steps.length + 1;
  const dismiss = () => {
    markSeenKey(guide.key);
    setOpen(false);
  };

  return (
    <div className="no-print fixed bottom-5 left-5 lg:left-[260px] z-30 flex items-end gap-2.5">
      <AnimatePresence mode="wait">
        {open ? (
          <motion.div
            key="bubble"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="flex items-end gap-2.5 max-w-[calc(100vw-2.5rem)]"
          >
            <button
              type="button"
              onClick={dismiss}
              title="Minimize guide"
              className="cursor-pointer hover:-translate-y-0.5 transition-transform"
            >
              <ComicMascot size={54} />
            </button>

            {/* Crisp Comic Speech Bubble */}
            <div className="relative w-[290px] sm:w-[320px] bg-white border-2 border-[#141619] rounded-2xl p-4 shadow-[4px_4px_0_#141619]">
              {/* Bubble tail */}
              <span
                aria-hidden="true"
                className="absolute -left-[9px] bottom-4 h-3.5 w-3.5 bg-white border-l-2 border-b-2 border-[#141619] rotate-45"
              />

              <div className="flex items-start justify-between gap-2 mb-1.5">
                <p className="text-[13px] font-bold text-[#141619] leading-snug">
                  {stepIdx === 0 ? guide.title : `Tip ${stepIdx} of ${guide.steps.length}`}
                </p>
                <button
                  type="button"
                  onClick={dismiss}
                  aria-label="Close guide"
                  className="p-0.5 rounded text-[#64676e] hover:text-[#141619] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="text-xs text-[#3b3e45] leading-relaxed min-h-[38px]">
                {stepIdx === 0 ? guide.intro : guide.steps[stepIdx - 1]}
              </p>

              <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#efeee9]">
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalSlides }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all ${
                        i === stepIdx ? 'w-4 bg-[#0D9488]' : 'w-1.5 bg-[#dcdbd5]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {stepIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => setStepIdx((i) => i - 1)}
                      aria-label="Previous tip"
                      className="h-7 w-7 rounded-lg border border-[#dcdbd5] flex items-center justify-center text-[#3b3e45] hover:bg-[#f4f3ef] cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {stepIdx < guide.steps.length ? (
                    <button
                      type="button"
                      onClick={() => setStepIdx((i) => i + 1)}
                      className="h-7 px-2.5 rounded-lg bg-[#1E3A8A] text-white text-[11px] font-semibold inline-flex items-center gap-0.5 hover:bg-[#1e316e] cursor-pointer"
                    >
                      {stepIdx === 0 ? 'Show me how' : 'Next'} <ChevronRight className="h-3 w-3" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={dismiss}
                      className="h-7 px-3 rounded-lg bg-[#0D9488] text-white text-[11px] font-semibold hover:bg-[#0f766e] cursor-pointer"
                    >
                      Got it!
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="chip"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            type="button"
            onClick={() => {
              setStepIdx(0);
              setOpen(true);
            }}
            title={`Show guide for ${guide.title}`}
            className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-white border-2 border-[#141619] shadow-[2px_2px_0_#141619] text-xs font-semibold text-[#141619] hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <ComicMascot size={30} />
            <span className="hidden sm:inline">Guide</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
