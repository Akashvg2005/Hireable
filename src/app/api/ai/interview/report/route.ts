import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { InterviewCategorySchema } from '@shared/schemas';
import { generateInterviewReport } from '@/lib/ai/provider';
import { guardApiRequest } from '@/lib/security/api-guard';

const InputSchema = z.object({
  category: InterviewCategorySchema,
  targetRole: z.string().min(1),
  transcript: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
        score: z.number().min(0).max(100).default(0),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'ai-interview-report', maxRequests: 15 });
  if (!guard.ok) return guard.response;
  try {
    const body = InputSchema.parse(await req.json());
    const result = await generateInterviewReport(body);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Report generation failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
