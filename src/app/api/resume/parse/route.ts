import { NextRequest, NextResponse } from 'next/server';
import { SKILLS_CATALOGUE } from '@shared/skill-catalogue';
import { guardApiRequest } from '@/lib/security/api-guard';
import { validateDocumentUpload } from '@/lib/security/file-validation';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'resume-parse', maxRequests: 10 });
  if (!guard.ok) return guard.response;
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'No resume file provided.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { kind, safeFileName } = validateDocumentUpload(file, buffer);
    let text = '';

    if (kind === 'docx') {
      const mammoth = await import('mammoth');
      const res = await mammoth.extractRawText({ buffer });
      text = res.value;
    } else if (kind === 'pdf') {
      const pdfParse = (await import('pdf-parse/lib/pdf-parse.js')).default;
      const res = await pdfParse(buffer);
      text = res.text;
    } else {
      text = buffer.toString('utf8');
    }

    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = text.match(/(?:\+?\d[\d\s\-()]{8,16}\d)/);
    const detectedSkills = SKILLS_CATALOGUE.filter((s) => {
      const candidates = [s.name, ...s.aliases];
      return candidates.some((c) => {
        if (c.length < 2) return false;
        const escaped = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i').test(text);
      });
    }).map((s) => s.name);

    return NextResponse.json({
      fileName: safeFileName,
      previewText: text.slice(0, 6000),
      suggestedName: lines[0]?.slice(0, 80) || '',
      email: emailMatch?.[0] || '',
      phone: phoneMatch?.[0] || '',
      detectedSkills: detectedSkills.slice(0, 25),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to read resume file.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
