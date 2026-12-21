import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { evaluateDescriptiveAnswer } from '@/lib/ai/provider';
import { guardApiRequest } from '@/lib/security/api-guard';

const RequestSchema = z.object({
  skillName: z.string().min(1),
  questionPrompt: z.string().min(1),
  rubricGuidance: z.string().optional(),
  rubricKeywords: z.array(z.string()).optional(),
  userAnswer: z.string().min(1).max(6000),
});

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'ai-eval', maxRequests: 20 });
  if (!guard.ok) return guard.response;
  try {
    const body = RequestSchema.parse(await req.json());
    const result = await evaluateDescriptiveAnswer(body);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Evaluation failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
