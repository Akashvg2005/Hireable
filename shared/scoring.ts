import type {
  ATSHeuristicResult,
  CareerWorkspace,
  ConfidenceLevel,
  ProficiencyLevel,
  ResumeContent,
} from './types';

// ============================================================================
// Profile Completeness (transparent breakdown, never an opaque score)
// ============================================================================

export interface CompletenessBreakdown {
  percent: number;
  checks: Array<{ id: string; label: string; done: boolean; weight: number; href: string }>;
}

export function computeProfileCompleteness(
  workspace: Pick<
    CareerWorkspace,
    'profile' | 'education' | 'experience' | 'projects' | 'certifications' | 'userSkills' | 'skillEvaluations'
  >
): CompletenessBreakdown {
  const checks = [
    {
      id: 'basics',
      label: 'Headline, location & summary',
      done: Boolean(workspace.profile.headline.trim() && workspace.profile.summary.trim()),
      weight: 15,
      href: '/profile',
    },
    {
      id: 'goals',
      label: 'Target roles & locations',
      done: workspace.profile.targetRoles.length > 0,
      weight: 10,
      href: '/profile',
    },
    {
      id: 'education',
      label: 'At least one education record',
      done: workspace.education.length > 0,
      weight: 15,
      href: '/profile',
    },
    {
      id: 'projects',
      label: 'At least one project with description',
      done: workspace.projects.some((p) => p.description.trim().length > 10),
      weight: 15,
      href: '/profile',
    },
    {
      id: 'experience',
      label: 'Work experience or internship (or certification)',
      done: workspace.experience.length > 0 || workspace.certifications.length > 0,
      weight: 15,
      href: '/profile',
    },
    {
      id: 'skills',
      label: 'At least 5 skills declared',
      done: workspace.userSkills.length >= 5,
      weight: 15,
      href: '/skills',
    },
    {
      id: 'evidence',
      label: 'At least 1 skill assessment completed',
      done: workspace.skillEvaluations.length > 0,
      weight: 15,
      href: '/assessments',
    },
  ];
  const percent = checks.reduce((sum, c) => sum + (c.done ? c.weight : 0), 0);
  return { percent, checks };
}

// ============================================================================
// Adaptive Assessment Helpers (PRD Section 7.3)
// ============================================================================

export function declaredLevelToDifficulty(level: ProficiencyLevel): number {
  switch (level) {
    case 'beginner':
      return 1;
    case 'basic':
      return 2;
    case 'intermediate':
      return 3;
    case 'advanced':
      return 4;
    case 'expert':
      return 5;
  }
}

export function nextAdaptiveDifficulty(current: number, score: number): number {
  if (score >= 80) return Math.min(5, current + 1);
  if (score < 45) return Math.max(1, current - 1);
  return current;
}

export function scoreToProficiency(score: number): ProficiencyLevel {
  if (score >= 88) return 'expert';
  if (score >= 74) return 'advanced';
  if (score >= 56) return 'intermediate';
  if (score >= 38) return 'basic';
  return 'beginner';
}

export function computeAssessmentConfidence(questionCount: number, difficulties: number[]): ConfidenceLevel {
  const spread =
    difficulties.length > 1 ? Math.max(...difficulties) - Math.min(...difficulties) : 0;
  if (questionCount >= 5 && spread >= 1) return 'high';
  if (questionCount >= 3) return 'medium';
  return 'low';
}

// ============================================================================
// Internal ATS-Oriented Heuristic Check (PRD Section 7.8)
// Always explicitly labelled as an internal heuristic, NOT an employer predictor.
// ============================================================================

const WEAK_VERBS = [
  'worked on',
  'helped',
  'responsible for',
  'assisted',
  'did',
  'made',
  'tried',
  'participated in',
  'handled',
];

export function evaluateATSHeuristic(
  content: ResumeContent,
  targetKeywords: string[] = []
): ATSHeuristicResult {
  const fullText = [
    content.headline,
    content.summary,
    ...content.experience.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...content.projects.flatMap((p) => [p.title, p.description, ...p.highlights]),
    ...content.skillGroups.flatMap((g) => g.skills),
    ...content.certifications.map((c) => c.name),
    ...content.achievements.map((a) => `${a.title} ${a.description}`),
  ]
    .join(' ')
    .toLowerCase();

  const missingSections: string[] = [];
  if (!content.summary.trim()) missingSections.push('Summary');
  if (content.education.length === 0) missingSections.push('Education');
  if (content.skillGroups.flatMap((g) => g.skills).length === 0) missingSections.push('Skills');
  if (content.projects.length === 0 && content.experience.length === 0) {
    missingSections.push('Experience or Projects');
  }

  const weakVerbsFound = WEAK_VERBS.filter((verb) =>
    new RegExp(`\\b${verb}\\b`, 'i').test(fullText)
  );

  const uniqueKeywords = Array.from(
    new Set(targetKeywords.map((k) => k.trim()).filter((k) => k.length >= 2))
  );
  const matchedKeywords = uniqueKeywords.filter((k) =>
    fullText.includes(k.toLowerCase())
  );
  const missingKeywords = uniqueKeywords.filter(
    (k) => !fullText.includes(k.toLowerCase())
  );

  const formattingWarnings: string[] = [];
  if (!content.email.trim()) formattingWarnings.push('Email address is missing.');
  if (!content.phone.trim()) formattingWarnings.push('Phone number is missing.');
  if (content.summary.length > 550) {
    formattingWarnings.push('Summary exceeds ~550 characters — consider tightening to 2–3 focused lines.');
  }
  const longBullets = [
    ...content.experience.flatMap((e) => e.bullets),
    ...content.projects.flatMap((p) => p.highlights),
  ].filter((b) => b.length > 220);
  if (longBullets.length > 0) {
    formattingWarnings.push(`${longBullets.length} bullet point(s) are very long — aim for 1–2 concise lines.`);
  }

  const suggestions: string[] = [];
  if (missingSections.length > 0) {
    suggestions.push(`Add missing standard sections: ${missingSections.join(', ')}.`);
  }
  if (weakVerbsFound.length > 0) {
    suggestions.push(
      `Replace passive phrases (${weakVerbsFound.slice(0, 3).join(', ')}) with strong truthful action verbs (Built, Designed, Automated, Analysed).`
    );
  }
  if (missingKeywords.length > 0) {
    suggestions.push(
      `If you genuinely have experience with them, reflect these job keywords: ${missingKeywords.slice(0, 5).join(', ')}.`
    );
  }
  const hasQuantified = /\b\d+%|\b\d+\+\b|\b\d+x\b|\b\d+\s*(users|ms|requests|hours|days|projects|students)\b/i.test(fullText);
  if (!hasQuantified) {
    suggestions.push('Add truthful, verifiable outcomes or scale where you genuinely know them (never invent numbers).');
  }

  // Transparent heuristic score calculation
  let score = 40;
  score += (4 - missingSections.length) * 10; // up to +40
  if (uniqueKeywords.length > 0) {
    score += Math.round((matchedKeywords.length / uniqueKeywords.length) * 20); // up to +20
  } else {
    score += 12;
  }
  score -= Math.min(12, weakVerbsFound.length * 3);
  score -= Math.min(12, formattingWarnings.length * 3);
  score = Math.max(0, Math.min(100, score));

  return {
    heuristicScore: score,
    disclaimer:
      'Internal heuristic only — not a prediction of any employer ATS outcome.',
    missingKeywords,
    matchedKeywords,
    weakVerbsFound,
    missingSections,
    formattingWarnings,
    suggestions,
  };
}
