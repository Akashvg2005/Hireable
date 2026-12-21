import { NextRequest, NextResponse } from 'next/server';
import { extractJobDescription } from '@/lib/ai/provider';
import { findSkillByText } from '@shared/skill-catalogue';
import { guardApiRequest } from '@/lib/security/api-guard';
import { validateDocumentUpload } from '@/lib/security/file-validation';

export const runtime = 'nodejs';

async function extractTextFromUpload(file: File): Promise<{ text: string; safeFileName: string }> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { kind, safeFileName } = validateDocumentUpload(file, buffer);

  if (kind === 'txt') {
    return { text: buffer.toString('utf8'), safeFileName };
  }
  if (kind === 'docx') {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value, safeFileName };
  }
  const pdfParse = (await import('pdf-parse/lib/pdf-parse.js')).default;
  const result = await pdfParse(buffer);
  return { text: result.text, safeFileName };
}

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'ai-parse-jd', maxRequests: 10 });
  if (!guard.ok) return guard.response;
  try {
    const contentType = req.headers.get('content-type') || '';
    let rawText = '';
    let sourceFileName: string | undefined;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      const textField = formData.get('rawText');
      if (file instanceof File && file.size > 0) {
        const extracted = await extractTextFromUpload(file);
        sourceFileName = extracted.safeFileName;
        rawText = extracted.text;
      } else if (typeof textField === 'string') {
        rawText = textField;
      }
    } else {
      const body = await req.json();
      rawText = typeof body?.rawText === 'string' ? body.rawText : '';
      sourceFileName = typeof body?.sourceFileName === 'string' ? body.sourceFileName : undefined;
    }

    if (rawText.trim().length < 25) {
      return NextResponse.json(
        { error: 'Please provide at least a short job description (25+ characters).' },
        { status: 400 }
      );
    }

    const { data, aiMeta } = await extractJobDescription(rawText);
    const enrichedRequirements = data.requirements.map((r, idx) => {
      const matched = findSkillByText(r.label);
      return {
        id: `req-${Date.now()}-${idx}`,
        label: r.label,
        category: r.category,
        priority: r.priority,
        notes: r.notes,
        linkedSkillId: matched?.id,
      };
    });

    return NextResponse.json({
      rawText: rawText.slice(0, 25000),
      sourceFileName,
      extracted: {
        ...data,
        requirements: enrichedRequirements,
      },
      aiMeta,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to parse job description.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
