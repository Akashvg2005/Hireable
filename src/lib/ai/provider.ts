import {
  AssistantReplyOutputSchema,
  BulletRewriteOutputSchema,
  DescriptiveEvalOutputSchema,
  HRVoiceEvalOutputSchema,
  InterviewReportOutputSchema,
  InterviewTurnOutputSchema,
  JDExtractionOutputSchema,
  PrepPlanOutputSchema,
} from '@shared/schemas';
import { PROMPT_VERSIONS, SYSTEM_PROMPTS } from '@shared/prompts';
import type {
  AIMetadata,
  AssistantReplyOutput,
  BulletRewriteOutput,
  DescriptiveEvalOutput,
  HRVoiceEvalOutput,
  InterviewCategory,
  InterviewReportOutput,
  InterviewTurnOutput,
  JDExtractionOutput,
  PrepPlanOutput,
} from '@shared/types';
import type { SpeechDeliveryMetrics } from '@shared/speech-analysis';
import {
  fallbackAssistantReply,
  fallbackEvaluateDescriptive,
  fallbackEvaluateHRVoice,
  fallbackExtractJD,
  fallbackGeneratePrepPlan,
  fallbackInterviewReport,
  fallbackInterviewTurn,
  fallbackRewriteBullet,
} from './fallback';
import { callGeminiJson, isGeminiConfigured, getGeminiModel } from './gemini';
import { wrapUntrustedText } from '@/lib/security/prompt-safety';

export interface AIResult<T> {
  data: T;
  aiMeta: AIMetadata;
}

export async function extractJobDescription(rawText: string): Promise<AIResult<JDExtractionOutput>> {
  const promptVersion = PROMPT_VERSIONS.jdExtract;
  if (isGeminiConfigured()) {
    try {
      const data = await callGeminiJson({
        systemInstruction: SYSTEM_PROMPTS.jdExtract,
        userPrompt: `Extract structured job requirements strictly from the following job description text:\n\n${wrapUntrustedText('job_description', rawText, 14000)}`,
        schema: JDExtractionOutputSchema,
        temperature: 0.1,
      });
      return {
        data,
        aiMeta: {
          provider: 'gemini',
          model: getGeminiModel(),
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: false,
        },
      };
    } catch (err) {
      const note = err instanceof Error ? err.message : 'Gemini call failed';
      return {
        data: fallbackExtractJD(rawText),
        aiMeta: {
          provider: 'fallback',
          model: 'deterministic-jd-parser',
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: true,
          note: `Used local fallback (${note}). Review extracted items before matching.`,
        },
      };
    }
  }
  return {
    data: fallbackExtractJD(rawText),
    aiMeta: {
      provider: 'fallback',
      model: 'deterministic-jd-parser',
      promptVersion,
      generatedAt: new Date().toISOString(),
      isFallback: true,
      note: 'GEMINI_API_KEY not configured — using local rule-based extractor. Review and edit items as needed.',
    },
  };
}

export async function evaluateDescriptiveAnswer(input: {
  skillName: string;
  questionPrompt: string;
  rubricGuidance?: string;
  rubricKeywords?: string[];
  userAnswer: string;
}): Promise<AIResult<DescriptiveEvalOutput>> {
  const promptVersion = PROMPT_VERSIONS.evalDescriptive;
  if (isGeminiConfigured()) {
    try {
      const data = await callGeminiJson({
        systemInstruction: SYSTEM_PROMPTS.evalDescriptive,
        userPrompt: `Skill: ${input.skillName}\nQuestion: ${input.questionPrompt}\nRubric guidance: ${input.rubricGuidance ?? 'Assess technical accuracy, clarity, and practical examples.'}\nKey concepts: ${(input.rubricKeywords ?? []).join(', ')}\n\nCandidate answer:\n${wrapUntrustedText('candidate_answer', input.userAnswer, 5000)}`,
        schema: DescriptiveEvalOutputSchema,
        temperature: 0.2,
      });
      return {
        data,
        aiMeta: {
          provider: 'gemini',
          model: getGeminiModel(),
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: false,
        },
      };
    } catch (err) {
      const note = err instanceof Error ? err.message : 'Gemini call failed';
      return {
        data: fallbackEvaluateDescriptive(input),
        aiMeta: {
          provider: 'fallback',
          model: 'rubric-keyword-evaluator',
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: true,
          note: `Used local rubric fallback (${note}).`,
        },
      };
    }
  }
  return {
    data: fallbackEvaluateDescriptive(input),
    aiMeta: {
      provider: 'fallback',
      model: 'rubric-keyword-evaluator',
      promptVersion,
      generatedAt: new Date().toISOString(),
      isFallback: true,
      note: 'GEMINI_API_KEY not configured — evaluated via local rubric heuristic.',
    },
  };
}

export async function generatePreparationPlan(input: {
  targetRole: string;
  durationWeeks: number;
  priorityGaps: string[];
  partialMatches: string[];
  evidencedStrengths: string[];
}): Promise<AIResult<PrepPlanOutput>> {
  const promptVersion = PROMPT_VERSIONS.prepPlan;
  if (isGeminiConfigured()) {
    try {
      const data = await callGeminiJson({
        systemInstruction: SYSTEM_PROMPTS.prepPlan,
        userPrompt: `Target role: ${input.targetRole}\nDuration: ${input.durationWeeks} weeks\nPriority gaps: ${input.priorityGaps.join(', ') || 'None specified'}\nPartial matches needing stronger evidence: ${input.partialMatches.join(', ') || 'None'}\nExisting evidenced strengths: ${input.evidencedStrengths.join(', ') || 'Building baseline'}\n\nGenerate 6 to 10 concrete, realistic tasks spread across weeks 1..${input.durationWeeks}.`,
        schema: PrepPlanOutputSchema,
        temperature: 0.3,
      });
      return {
        data,
        aiMeta: {
          provider: 'gemini',
          model: getGeminiModel(),
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: false,
        },
      };
    } catch (err) {
      const note = err instanceof Error ? err.message : 'Gemini call failed';
      return {
        data: fallbackGeneratePrepPlan(input),
        aiMeta: {
          provider: 'fallback',
          model: 'structured-plan-builder',
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: true,
          note: `Used local plan builder (${note}).`,
        },
      };
    }
  }
  return {
    data: fallbackGeneratePrepPlan(input),
    aiMeta: {
      provider: 'fallback',
      model: 'structured-plan-builder',
      promptVersion,
      generatedAt: new Date().toISOString(),
      isFallback: true,
      note: 'GEMINI_API_KEY not configured — generated via deterministic gap-to-plan builder.',
    },
  };
}

export async function rewriteResumeBullet(input: {
  text: string;
  kind: 'bullet' | 'summary';
  targetRole?: string;
}): Promise<AIResult<BulletRewriteOutput>> {
  const promptVersion = PROMPT_VERSIONS.resumeRewrite;
  if (isGeminiConfigured()) {
    try {
      const data = await callGeminiJson({
        systemInstruction: SYSTEM_PROMPTS.resumeRewrite,
        userPrompt: `Kind: ${input.kind}\nTarget role: ${input.targetRole ?? 'Not specified'}\nOriginal text:\n${wrapUntrustedText('resume_text', input.text, 2000)}\n\nRewrite concisely while strictly preserving truthfulness. Never invent numbers, employers, dates, or credentials.`,
        schema: BulletRewriteOutputSchema,
        temperature: 0.25,
      });
      return {
        data,
        aiMeta: {
          provider: 'gemini',
          model: getGeminiModel(),
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: false,
        },
      };
    } catch (err) {
      const note = err instanceof Error ? err.message : 'Gemini call failed';
      return {
        data: fallbackRewriteBullet(input),
        aiMeta: {
          provider: 'fallback',
          model: 'ethical-verb-refiner',
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: true,
          note: `Used local ethical editor (${note}).`,
        },
      };
    }
  }
  return {
    data: fallbackRewriteBullet(input),
    aiMeta: {
      provider: 'fallback',
      model: 'ethical-verb-refiner',
      promptVersion,
      generatedAt: new Date().toISOString(),
      isFallback: true,
      note: 'GEMINI_API_KEY not configured — using local action-verb & clarity refiner.',
    },
  };
}

export interface AssistantContextSummary {
  fullName: string;
  careerStage: string;
  targetRoles: string[];
  skills: string[];
  assessedSkills: Array<{ name: string; score: number; level: string }>;
  projectTitles: string[];
  experienceTitles?: string[];
  latestMatch?: {
    jdTitle: string;
    company: string;
    evidenced: number;
    partial: number;
    gaps: string[];
  };
  activePlanTasksRemaining: number;
  completenessPercent: number;
  currentPage?: string;
}

export async function answerCareerAssistant(input: {
  question: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  contextSummary: AssistantContextSummary;
}): Promise<AIResult<AssistantReplyOutput>> {
  const promptVersion = PROMPT_VERSIONS.careerAssistant;
  if (isGeminiConfigured()) {
    try {
      const historyBlock =
        input.history && input.history.length > 0
          ? `\nRecent conversation (for follow-up context):\n${input.history
              .slice(-6)
              .map((m) => `${m.role.toUpperCase()}: ${m.content.slice(0, 500)}`)
              .join('\n')}\n`
          : '';
      const data = await callGeminiJson({
        systemInstruction: SYSTEM_PROMPTS.careerAssistant,
        userPrompt: `User profile context (sole source of truth for personal facts):\n${wrapUntrustedText('profile_context', JSON.stringify(input.contextSummary, null, 2), 6000)}${historyBlock}\nUser question/doubt:\n${wrapUntrustedText('user_message', input.question, 2000)}`,
        schema: AssistantReplyOutputSchema,
        temperature: 0.35,
      });
      return {
        data,
        aiMeta: {
          provider: 'gemini',
          model: getGeminiModel(),
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: false,
        },
      };
    } catch (err) {
      const note = err instanceof Error ? err.message : 'Gemini call failed';
      return {
        data: fallbackAssistantReply(input),
        aiMeta: {
          provider: 'fallback',
          model: 'grounded-context-assistant',
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: true,
          note: `Used local assistant fallback (${note}).`,
        },
      };
    }
  }
  return {
    data: fallbackAssistantReply(input),
    aiMeta: {
      provider: 'fallback',
      model: 'grounded-context-assistant',
      promptVersion,
      generatedAt: new Date().toISOString(),
      isFallback: true,
      note: 'GEMINI_API_KEY not configured — using local grounded doubt-solving assistant.',
    },
  };
}

export async function generateInterviewTurn(input: {
  category: InterviewCategory;
  targetRole: string;
  targetJdTitle?: string;
  skills: string[];
  difficulty: number;
  turnIndex: number;
  plannedQuestions: number;
  topProjectTitle?: string;
  history: Array<{ question: string; answer: string }>;
  previousAnswer?: string;
}): Promise<AIResult<InterviewTurnOutput>> {
  const promptVersion = PROMPT_VERSIONS.interviewTurn;
  if (isGeminiConfigured()) {
    try {
      const historyText = input.history
        .map((h, i) => `Q${i + 1}: ${h.question}\nA${i + 1}: ${h.answer}`)
        .join('\n\n');
      const data = await callGeminiJson({
        systemInstruction: SYSTEM_PROMPTS.interviewTurn,
        userPrompt: `Category: ${input.category}\nTarget role: ${input.targetRole}\nTarget JD: ${input.targetJdTitle || 'None'}\nSkills: ${input.skills.join(', ') || 'General'}\nCurrent difficulty (1-5): ${input.difficulty}\nTurn index: ${input.turnIndex + 1} of ${input.plannedQuestions}\nCandidate top project: ${input.topProjectTitle || 'None'}\n\nTranscript so far:\n${historyText || '(Opening turn — ask the first question.)'}\n\n${input.previousAnswer ? `Evaluate the candidate's latest answer and ask the next question (or a contextual follow-up).` : 'Ask a welcoming, well-scoped opening question.'}`,
        schema: InterviewTurnOutputSchema,
        temperature: 0.4,
      });
      return {
        data,
        aiMeta: {
          provider: 'gemini',
          model: getGeminiModel(),
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: false,
        },
      };
    } catch (err) {
      const note = err instanceof Error ? err.message : 'Gemini call failed';
      return {
        data: fallbackInterviewTurn({
          category: input.category,
          targetRole: input.targetRole,
          difficulty: input.difficulty,
          turnIndex: input.turnIndex,
          previousAnswer: input.previousAnswer,
          primarySkill: input.skills[0],
          topProjectTitle: input.topProjectTitle,
        }),
        aiMeta: {
          provider: 'fallback',
          model: 'structured-interviewer-fallback',
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: true,
          note: `Used local fallback (${note}).`,
        },
      };
    }
  }
  return {
    data: fallbackInterviewTurn({
      category: input.category,
      targetRole: input.targetRole,
      difficulty: input.difficulty,
      turnIndex: input.turnIndex,
      previousAnswer: input.previousAnswer,
      primarySkill: input.skills[0],
      topProjectTitle: input.topProjectTitle,
    }),
    aiMeta: {
      provider: 'fallback',
      model: 'structured-interviewer-fallback',
      promptVersion,
      generatedAt: new Date().toISOString(),
      isFallback: true,
      note: 'GEMINI_API_KEY not configured — using structured local interviewer.',
    },
  };
}

export async function generateInterviewReport(input: {
  category: InterviewCategory;
  targetRole: string;
  transcript: Array<{ question: string; answer: string; score: number }>;
}): Promise<AIResult<InterviewReportOutput>> {
  const promptVersion = PROMPT_VERSIONS.interviewReport;
  if (isGeminiConfigured()) {
    try {
      const formatted = input.transcript
        .map((t, i) => `Q${i + 1}: ${t.question}\nA${i + 1}: ${t.answer}`)
        .join('\n\n');
      const data = await callGeminiJson({
        systemInstruction: SYSTEM_PROMPTS.interviewReport,
        userPrompt: `Category: ${input.category}\nTarget role: ${input.targetRole}\n\nComplete transcript:\n${wrapUntrustedText('transcript', formatted, 12000)}\n\nReturn fair, constructive feedback across all 5 dimensions.`,
        schema: InterviewReportOutputSchema,
        temperature: 0.25,
      });
      return {
        data,
        aiMeta: {
          provider: 'gemini',
          model: getGeminiModel(),
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: false,
        },
      };
    } catch (err) {
      const note = err instanceof Error ? err.message : 'Gemini call failed';
      return {
        data: fallbackInterviewReport(input),
        aiMeta: {
          provider: 'fallback',
          model: 'rubric-interview-report',
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: true,
          note: `Used local fallback (${note}).`,
        },
      };
    }
  }
  return {
    data: fallbackInterviewReport(input),
    aiMeta: {
      provider: 'fallback',
      model: 'rubric-interview-report',
      promptVersion,
      generatedAt: new Date().toISOString(),
      isFallback: true,
      note: 'GEMINI_API_KEY not configured — evaluated via local rubric fallback.',
    },
  };
}

export async function evaluateHRVoiceAnswer(input: {
  question: string;
  targetRole: string;
  candidateName?: string;
  transcript: string;
  metrics: SpeechDeliveryMetrics;
}): Promise<AIResult<HRVoiceEvalOutput>> {
  const promptVersion = PROMPT_VERSIONS.hrVoiceEval;
  if (isGeminiConfigured()) {
    try {
      const data = await callGeminiJson({
        systemInstruction: SYSTEM_PROMPTS.hrVoiceEval,
        userPrompt: `Target role: ${input.targetRole}\nCandidate name (ONLY for checking negative constraints like "without telling your name"): ${input.candidateName || 'Unknown'}\nHR question asked: ${input.question}\n\nCandidate spoken transcript:\n${wrapUntrustedText('transcript', input.transcript, 5000)}\n\nObjective delivery metrics (computed deterministically):\n${JSON.stringify({
          durationSeconds: input.metrics.durationSeconds,
          wordCount: input.metrics.wordCount,
          wordsPerMinute: input.metrics.wordsPerMinute,
          paceLabel: input.metrics.paceLabel,
          fillerCount: input.metrics.fillerCount,
          fillerBreakdown: input.metrics.fillerBreakdown,
          iCount: input.metrics.iCount,
          weCount: input.metrics.weCount,
          ownershipRatio: input.metrics.ownershipRatio,
          hedgesFound: input.metrics.hedgesFound,
          starSignals: input.metrics.starSignals,
        }, null, 2)}\n\nEvaluate correctness, answering behaviour, and delivery suggestions.`,
        schema: HRVoiceEvalOutputSchema,
        temperature: 0.25,
      });
      return {
        data,
        aiMeta: {
          provider: 'gemini',
          model: getGeminiModel(),
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: false,
        },
      };
    } catch (err) {
      const note = err instanceof Error ? err.message : 'Gemini call failed';
      return {
        data: fallbackEvaluateHRVoice(input),
        aiMeta: {
          provider: 'fallback',
          model: 'hr-voice-behavior-heuristic',
          promptVersion,
          generatedAt: new Date().toISOString(),
          isFallback: true,
          note: `Used local HR voice fallback (${note}).`,
        },
      };
    }
  }
  return {
    data: fallbackEvaluateHRVoice(input),
    aiMeta: {
      provider: 'fallback',
      model: 'hr-voice-behavior-heuristic',
      promptVersion,
      generatedAt: new Date().toISOString(),
      isFallback: true,
      note: 'GEMINI_API_KEY not configured — evaluated via local speech & behavior heuristic.',
    },
  };
}
