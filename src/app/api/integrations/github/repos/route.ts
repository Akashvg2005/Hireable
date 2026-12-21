import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { findSkillByText } from '@shared/skill-catalogue';
import { guardApiRequest } from '@/lib/security/api-guard';

export const runtime = 'nodejs';

const QuerySchema = z.object({
  username: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-zA-Z0-9-]+$/, 'Enter a valid GitHub username (letters, numbers, hyphens).'),
});

interface GitHubRepoResponse {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics?: string[];
  updated_at: string;
  fork: boolean;
}

/**
 * Fetches PUBLIC GitHub repositories using the official GitHub REST API.
 * Strictly follows PRD Section 7.4: no scraping, no commit counts treated as proficiency proof.
 */
export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'int-github', maxRequests: 15 });
  if (!guard.ok) return guard.response;
  try {
    const { username } = QuerySchema.parse(await req.json());
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Hireable-Career-Platform/1.0',
    };
    const token = process.env.GITHUB_PUBLIC_API_TOKEN?.trim();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=15&type=owner`,
      { headers, next: { revalidate: 300 } }
    );

    if (res.status === 404) {
      return NextResponse.json(
        { error: `GitHub user "${username}" was not found.` },
        { status: 404 }
      );
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `GitHub API returned HTTP ${res.status}. Try again later.` },
        { status: res.status === 403 ? 429 : 502 }
      );
    }

    const repos = (await res.json()) as GitHubRepoResponse[];
    const languageTotals = new Map<string, number>();

    const normalized = repos
      .filter((r) => !r.fork)
      .slice(0, 12)
      .map((r) => {
        if (r.language) {
          languageTotals.set(r.language, (languageTotals.get(r.language) || 0) + 1);
        }
        const candidateLabels = [r.language || '', ...(r.topics || [])].filter(Boolean);
        const linkedSkillIds = Array.from(
          new Set(
            candidateLabels
              .map((label) => findSkillByText(label)?.id)
              .filter((id): id is string => Boolean(id))
          )
        );
        return {
          id: r.id,
          name: r.name,
          description: r.description || '',
          url: r.html_url,
          language: r.language || '',
          stars: r.stargazers_count,
          topics: r.topics || [],
          updatedAt: r.updated_at,
          linkedSkillIds,
        };
      });

    const languages = Array.from(languageTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, repoCount]) => ({ name, repoCount }));

    return NextResponse.json({
      username,
      profileUrl: `https://github.com/${username}`,
      repos: normalized,
      languages,
      note: 'Public repository metadata via official GitHub API. Select which items you approve to import — repository activity is not treated as proof of proficiency.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'GitHub lookup failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
