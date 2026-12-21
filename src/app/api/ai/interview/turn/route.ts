import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { InterviewCategorySchema } from '@shared/schemas';
import { generateInterviewTurn } from '@/lib/ai/provider';
import { guardApiRequest } from '@/lib/security/api-guard';

const InputSchema = z.object({
  category: InterviewCategorySchema,
  targetRole: z.string().min(1),
  targetJdTitle: z.string().optional(),
  skills: z.array(z.string()).default([]),
  difficulty: z.number().int().min(1).max(5).default(3),
  turnIndex: z.number().int().min(0).max(12).default(0),
  plannedQuestions: z.number().int().min(2).max(10).default(5),
  topProjectTitle: z.string().optional(),
  history: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .default([]),
  previousAnswer: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'ai-interview-turn', maxRequests: 25 });
  if (!guard.ok) return guard.response;
  try {
    const body = InputSchema.parse(await req.json());
    const result = await generateInterviewTurn(body);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Interview turn failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
