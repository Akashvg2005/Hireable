import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generatePreparationPlan } from '@/lib/ai/provider';
import { guardApiRequest } from '@/lib/security/api-guard';

const RequestSchema = z.object({
  targetRole: z.string().min(1),
  durationWeeks: z.number().int().min(1).max(12).default(4),
  priorityGaps: z.array(z.string()).default([]),
  partialMatches: z.array(z.string()).default([]),
  evidencedStrengths: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'ai-prep', maxRequests: 10 });
  if (!guard.ok) return guard.response;
  try {
    const body = RequestSchema.parse(await req.json());
    const result = await generatePreparationPlan(body);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate prep plan';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
