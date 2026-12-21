import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { rewriteResumeBullet } from '@/lib/ai/provider';
import { guardApiRequest } from '@/lib/security/api-guard';

const RequestSchema = z.object({
  text: z.string().min(4).max(2000),
  kind: z.enum(['bullet', 'summary']).default('bullet'),
  targetRole: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'ai-rewrite', maxRequests: 25 });
  if (!guard.ok) return guard.response;
  try {
    const body = RequestSchema.parse(await req.json());
    const result = await rewriteResumeBullet(body);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to rewrite text';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
