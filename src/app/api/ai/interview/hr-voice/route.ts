import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { analyzeSpeechTranscript } from '@shared/speech-analysis';
import { evaluateHRVoiceAnswer } from '@/lib/ai/provider';
import { guardApiRequest } from '@/lib/security/api-guard';

const InputSchema = z.object({
  question: z.string().min(4),
  targetRole: z.string().min(1).default('Early-Career Role'),
  candidateName: z.string().optional(),
  transcript: z.string().min(3).max(6000),
  durationSeconds: z.number().min(1).max(600).default(30),
});

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'ai-hr-voice', maxRequests: 25 });
  if (!guard.ok) return guard.response;
  try {
    const body = InputSchema.parse(await req.json());
    const metrics = analyzeSpeechTranscript(body.transcript, body.durationSeconds);
    const result = await evaluateHRVoiceAnswer({
      question: body.question,
      targetRole: body.targetRole,
      candidateName: body.candidateName,
      transcript: body.transcript,
      metrics,
    });
    return NextResponse.json({
      metrics,
      evaluation: result.data,
      aiMeta: result.aiMeta,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'HR voice evaluation failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
