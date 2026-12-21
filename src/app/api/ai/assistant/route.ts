import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { answerCareerAssistant } from '@/lib/ai/provider';
import { guardApiRequest } from '@/lib/security/api-guard';

const RequestSchema = z.object({
  question: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })
    )
    .max(12)
    .optional(),
  contextSummary: z.object({
    fullName: z.string(),
    careerStage: z.string(),
    targetRoles: z.array(z.string()),
    skills: z.array(z.string()),
    assessedSkills: z.array(
      z.object({
        name: z.string(),
        score: z.number(),
        level: z.string(),
      })
    ),
    projectTitles: z.array(z.string()),
    experienceTitles: z.array(z.string()).optional(),
    latestMatch: z
      .object({
        jdTitle: z.string(),
        company: z.string(),
        evidenced: z.number(),
        partial: z.number(),
        gaps: z.array(z.string()),
      })
      .optional(),
    activePlanTasksRemaining: z.number(),
    completenessPercent: z.number(),
    currentPage: z.string().optional(),
  }),
});

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'ai-assistant', maxRequests: 25 });
  if (!guard.ok) return guard.response;
  try {
    const body = RequestSchema.parse(await req.json());
    const result = await answerCareerAssistant(body);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Assistant error';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
