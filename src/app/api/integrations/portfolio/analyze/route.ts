import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { SKILLS_CATALOGUE } from '@shared/skill-catalogue';
import { guardApiRequest } from '@/lib/security/api-guard';

export const runtime = 'nodejs';

const InputSchema = z.object({
  url: z.string().url('Enter a valid URL starting with https:// or http://'),
});

function isDisallowedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '0.0.0.0' || h === '::1' || h.endsWith('.local')) {
    return true;
  }
  // Block private IPv4 ranges & metadata IPs (SSRF guard)
  if (/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(h)) {
    return true;
  }
  return false;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'int-portfolio', maxRequests: 12 });
  if (!guard.ok) return guard.response;
  try {
    const { url } = InputSchema.parse(await req.json());
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) {
      return NextResponse.json({ error: 'Only http/https URLs are supported.' }, { status: 400 });
    }
    if (isDisallowedHost(parsed.hostname)) {
      return NextResponse.json({ error: 'Private or local addresses cannot be scanned.' }, { status: 400 });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'Hireable-Portfolio-Preview/1.0' },
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return NextResponse.json(
        { error: `Portfolio URL returned HTTP ${res.status}.` },
        { status: 502 }
      );
    }

    const html = (await res.text()).slice(0, 120000);
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch =
      html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["']/i) ||
      html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([\s\S]*?)["']/i);
    const textOnly = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');

    const detectedSkills = SKILLS_CATALOGUE.filter((s) =>
      [s.name, ...s.aliases].some((alias) => {
        if (alias.length < 3) return false;
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i').test(textOnly);
      })
    ).slice(0, 15);

    return NextResponse.json({
      url: parsed.toString(),
      title: titleMatch ? decodeHtml(titleMatch[1]) : parsed.hostname,
      description: descMatch ? decodeHtml(descMatch[1]) : '',
      detectedSkills: detectedSkills.map((s) => ({ id: s.id, name: s.name })),
      note: 'Review extracted details before approving them onto your profile.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to analyse portfolio URL.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
