import { SKILLS_CATALOGUE } from '@shared/skill-catalogue';
import type {
  AssistantReplyOutput,
  BulletRewriteOutput,
  DescriptiveEvalOutput,
  HRVoiceEvalOutput,
  InterviewCategory,
  InterviewReportOutput,
  InterviewTurnOutput,
  JDExtractionOutput,
  PrepPlanOutput,
} from '@shared/types';
import type { SpeechDeliveryMetrics } from '@shared/speech-analysis';

// ============================================================================
// Transparent, deterministic fallback adapters (strictly NO fabrication!)
// ============================================================================

export function fallbackExtractJD(rawText: string): JDExtractionOutput {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Best-effort title & company extraction only when explicitly present
  let title = lines[0]?.replace(/^(role|title|position|job title)\s*[:\-]\s*/i, '').slice(0, 90) || 'Target Role';
  let company = '';
  let location = '';
  let workArrangement: 'onsite' | 'hybrid' | 'remote' | 'unspecified' = 'unspecified';
  let experienceRequirement = '';
  let educationRequirement = '';
  const recruitmentStages: string[] = [];

  for (const line of lines.slice(0, 20)) {
    const companyMatch = line.match(/^(company|organization|employer)\s*[:\-]\s*(.+)$/i);
    if (companyMatch) company = companyMatch[2].trim();
    const roleMatch = line.match(/^(role|title|position|job title)\s*[:\-]\s*(.+)$/i);
    if (roleMatch) title = roleMatch[2].trim();
    const locMatch = line.match(/^(location|city)\s*[:\-]\s*(.+)$/i);
    if (locMatch) location = locMatch[2].trim();
    const expMatch = line.match(/(\d+\+?\s*(?:-\s*\d+)?\s*years?(?:\s+of\s+experience)?|fresher|entry[- ]level|0-\d+\s*years?)/i);
    if (expMatch && !experienceRequirement) experienceRequirement = expMatch[0].trim();
    if (/\b(b\.?tech|b\.?e\.?|bachelor|b\.?sc|mca|m\.?tech|computer science|equivalent degree)\b/i.test(line) && !educationRequirement) {
      educationRequirement = line.slice(0, 120);
    }
  }

  const lower = rawText.toLowerCase();
  if (/\bhybrid\b/.test(lower)) workArrangement = 'hybrid';
  else if (/\bremote\b/.test(lower)) workArrangement = 'remote';
  else if (/\bon[- ]?site\b|\bin[- ]?office\b/.test(lower)) workArrangement = 'onsite';

  // Detect explicitly stated recruitment stages only
  const stageChecks: Array<[RegExp, string]> = [
    [/online (?:assessment|test|coding)|coding round/i, 'Online Assessment'],
    [/technical interview|technical round/i, 'Technical Interview'],
    [/system design round|system design interview/i, 'System Design Round'],
    [/hr (?:round|interview)|behavioral interview/i, 'HR / Behavioral Interview'],
    [/managerial round|hiring manager/i, 'Hiring Manager Interview'],
  ];
  for (const [regex, label] of stageChecks) {
    if (regex.test(rawText)) recruitmentStages.push(label);
  }

  // Split into preferred section vs mandatory section if headings exist
  const preferredSplitIndex = lower.search(/nice to have|preferred|good to have|bonus|plus\s*[:\n]/);
  const mandatoryText = preferredSplitIndex >= 0 ? rawText.slice(0, preferredSplitIndex) : rawText;
  const preferredText = preferredSplitIndex >= 0 ? rawText.slice(preferredSplitIndex) : '';

  const requirements: JDExtractionOutput['requirements'] = [];
  const seen = new Set<string>();

  const scanSkills = (text: string, priority: 'mandatory' | 'preferred') => {
    for (const skill of SKILLS_CATALOGUE) {
      if (seen.has(skill.id)) continue;
      const candidates = [skill.name, ...skill.aliases];
      const matched = candidates.some((c) => {
        if (c.length < 2) return false;
        const escaped = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i').test(text);
      });
      if (matched) {
        seen.add(skill.id);
        requirements.push({
          label: skill.name,
          category: skill.categoryId === 'soft-skills' ? 'soft_skill' : 'skill',
          priority,
          notes: '',
        });
      }
    }
  };

  scanSkills(mandatoryText, 'mandatory');
  if (preferredText) scanSkills(preferredText, 'preferred');

  if (experienceRequirement) {
    requirements.push({
      label: experienceRequirement,
      category: 'experience',
      priority: 'mandatory',
      notes: 'Extracted from JD experience line',
    });
  }
  if (educationRequirement) {
    requirements.push({
      label: educationRequirement,
      category: 'education',
      priority: 'preferred',
      notes: 'Review degree/equivalent phrasing',
    });
  }

  return {
    title,
    company,
    location,
    workArrangement,
    experienceRequirement,
    educationRequirement,
    recruitmentStages,
    requirements: requirements.slice(0, 24),
  };
}

export function fallbackEvaluateDescriptive(input: {
  skillName: string;
  questionPrompt: string;
  rubricKeywords?: string[];
  userAnswer: string;
}): DescriptiveEvalOutput {
  const answer = input.userAnswer.trim();
  const lower = answer.toLowerCase();
  const words = answer.split(/\s+/).filter(Boolean).length;

  if (words < 8) {
    return {
      score: 25,
      feedback:
        'Your response is too brief to demonstrate depth. Aim for 2–4 concise sentences covering the core idea, why it matters, and a concrete example.',
      strengths: words > 0 ? ['Submitted an initial attempt'] : [],
      gaps: ['Needs clearer conceptual explanation', 'Add a practical example or trade-off'],
    };
  }

  const keywords = input.rubricKeywords ?? [input.skillName.toLowerCase(), 'example', 'use', 'because'];
  const matched = keywords.filter((kw) => lower.includes(kw.toLowerCase()));
  const missing = keywords.filter((kw) => !lower.includes(kw.toLowerCase()));

  const keywordRatio = keywords.length > 0 ? matched.length / keywords.length : 0.5;
  const depthBonus = Math.min(20, Math.round(words / 6));
  const rawScore = Math.round(35 + keywordRatio * 48 + depthBonus * 0.85);
  const score = Math.max(25, Math.min(92, rawScore));

  const strengths: string[] = [];
  if (matched.length > 0) {
    strengths.push(`Addressed key concepts: ${matched.slice(0, 4).join(', ')}`);
  }
  if (words >= 35) {
    strengths.push('Provided structured detail and context');
  }
  if (/\b(for example|e\.g\.|in my project|for instance|because)\b/i.test(lower)) {
    strengths.push('Connected reasoning with examples or cause-and-effect');
  }

  const gaps: string[] = [];
  if (missing.length > 0) {
    gaps.push(`Consider also discussing: ${missing.slice(0, 3).join(', ')}`);
  }
  if (words < 25) {
    gaps.push('Expand briefly with one real-world scenario or edge case');
  }

  return {
    score,
    feedback:
      score >= 75
        ? `Strong conceptual coverage of ${input.skillName}. To push further, mention trade-offs or failure modes explicitly.`
        : score >= 52
          ? `Solid foundation on ${input.skillName}. Tightening your explanation around key missing terms and a specific example will strengthen it.`
          : `Good starting point, though several core ideas for ${input.skillName} are missing. Review the explanation below and retry once refreshed.`,
    strengths: strengths.length > 0 ? strengths : ['Clear effort to articulate your thinking'],
    gaps: gaps.length > 0 ? gaps : ['No major rubric gaps flagged by the local heuristic'],
  };
}

export function fallbackGeneratePrepPlan(input: {
  targetRole: string;
  durationWeeks: number;
  priorityGaps: string[];
  partialMatches: string[];
  evidencedStrengths: string[];
}): PrepPlanOutput {
  const weeks = Math.max(1, Math.min(12, input.durationWeeks || 4));
  const tasks: PrepPlanOutput['tasks'] = [];

  input.priorityGaps.slice(0, 4).forEach((gap, idx) => {
    const week = Math.min(weeks, (idx % weeks) + 1);
    tasks.push({
      title: `Close core gap: ${gap}`,
      area: 'skill_gap',
      priority: 'high',
      weekNumber: week,
      estimatedHours: 4,
      rationale: `${gap} was flagged as a priority gap for ${input.targetRole}.`,
      actionSteps: [
        `Study foundational concepts and common patterns in ${gap}.`,
        `Build a small working snippet or note documenting key trade-offs.`,
        `Take an adaptive assessment in Hireable to record an evidence signal.`,
      ],
    });
  });

  input.partialMatches.slice(0, 2).forEach((partial, idx) => {
    const week = Math.min(weeks, ((idx + 1) % weeks) + 1);
    tasks.push({
      title: `Add project evidence for ${partial}`,
      area: 'project_evidence',
      priority: 'medium',
      weekNumber: week,
      estimatedHours: 3,
      rationale: `${partial} appears in your profile but needs stronger project or assessment proof.`,
      actionSteps: [
        `Link an existing project or create a focused mini-demo highlighting ${partial}.`,
        `Document your specific contribution and link it under Profile → Projects.`,
      ],
    });
  });

  tasks.push({
    title: 'Practice aptitude & technical fundamentals',
    area: 'technical',
    priority: 'medium',
    weekNumber: Math.min(weeks, 2),
    estimatedHours: 2.5,
    rationale: `Regular timed practice reinforces recall alongside role-specific skills.`,
    actionSteps: [
      'Complete one timed quantitative/logical reasoning drill.',
      'Review core CS concepts (DSA complexity, DBMS/ACID, HTTP & REST).',
    ],
  });

  tasks.push({
    title: 'Draft 3 STAR stories for HR & behavioral rounds',
    area: 'hr',
    priority: 'medium',
    weekNumber: Math.min(weeks, Math.max(1, weeks - 1)),
    estimatedHours: 2,
    rationale: 'Structured storytelling turns your real projects and challenges into memorable answers.',
    actionSteps: [
      'Write Situation, Task, Action, and truthful Result for a technical blocker, teamwork moment, and proudest project.',
      'Keep each story under 90 seconds when spoken aloud.',
    ],
  });

  tasks.push({
    title: `Tailor and verify resume for ${input.targetRole}`,
    area: 'resume',
    priority: 'high',
    weekNumber: weeks,
    estimatedHours: 2,
    rationale: 'Surface your evidenced matches clearly without inventing experience or metrics.',
    actionSteps: [
      'Create a role-specific version in Resume Studio.',
      'Run the internal ATS heuristic check and replace weak verbs.',
      'Export clean PDF/DOCX after final proofreading.',
    ],
  });

  return {
    overview: `A focused ${weeks}-week preparation roadmap for ${input.targetRole}, prioritizing ${input.priorityGaps.length} gap(s) and strengthening ${input.partialMatches.length} partial match(es) while keeping your existing strengths visible.`,
    tasks,
  };
}

const VERB_UPGRADES: Array<[RegExp, string]> = [
  [/^worked on\s+/i, 'Built '],
  [/^helped\s+(with\s+|to\s+)?/i, 'Contributed to '],
  [/^responsible for\s+/i, 'Owned '],
  [/^assisted\s+(with\s+|in\s+)?/i, 'Supported '],
  [/^made\s+/i, 'Developed '],
  [/^did\s+/i, 'Executed '],
  [/^handled\s+/i, 'Managed '],
  [/^participated in\s+/i, 'Collaborated in '],
];

export function fallbackRewriteBullet(input: {
  text: string;
  kind: 'bullet' | 'summary';
  targetRole?: string;
}): BulletRewriteOutput {
  let rewritten = input.text.trim().replace(/\s+/g, ' ');
  const changes: string[] = [];

  if (input.kind === 'bullet') {
    for (const [pattern, replacement] of VERB_UPGRADES) {
      if (pattern.test(rewritten)) {
        rewritten = rewritten.replace(pattern, replacement);
        changes.push(`Replaced weak opening phrase with "${replacement.trim()}"`);
        break;
      }
    }
    if (rewritten.length > 0) {
      rewritten = rewritten.charAt(0).toUpperCase() + rewritten.slice(1);
    }
    if (!/[.!?]$/.test(rewritten) && rewritten.length > 0) {
      rewritten += '.';
    }
    const hasNumber = /\d/.test(rewritten);
    let placeholdersUsed = false;
    if (!hasNumber && rewritten.length > 20) {
      rewritten = rewritten.replace(/\.$/, '') + ', supporting [optional truthful outcome/scope].';
      placeholdersUsed = true;
      changes.push('Added an optional bracketed placeholder where you can insert a real outcome if known');
    }
    return {
      rewritten,
      changesSummary:
        changes.length > 0
          ? changes.join('; ')
          : 'Tightened spacing and punctuation while preserving your exact facts.',
      placeholdersUsed,
      integrityNote:
        'No facts, metrics, dates, or achievements were invented. Review and remove any bracketed placeholder you do not have real data for.',
    };
  }

  // Summary refinement
  if (input.targetRole && !rewritten.toLowerCase().includes(input.targetRole.toLowerCase())) {
    rewritten = `${rewritten.replace(/\.$/, '')}. Focused on ${input.targetRole} opportunities.`;
    changes.push(`Aligned closing focus with ${input.targetRole}`);
  }
  return {
    rewritten,
    changesSummary:
      changes.length > 0 ? changes.join('; ') : 'Normalized summary formatting without adding unverified claims.',
    placeholdersUsed: false,
    integrityNote: 'Strictly preserved your submitted facts.',
  };
}

export function fallbackAssistantReply(input: {
  question: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  contextSummary: {
    fullName: string;
    careerStage: string;
    targetRoles: string[];
    skills: string[];
    assessedSkills: Array<{ name: string; score: number; level: string }>;
    projectTitles: string[];
    experienceTitles?: string[];
    latestMatch?: {
      jdTitle: string;
      company: string;
      evidenced: number;
      partial: number;
      gaps: string[];
    };
    activePlanTasksRemaining: number;
    completenessPercent: number;
    currentPage?: string;
  };
}): AssistantReplyOutput {
  const q = input.question.toLowerCase();
  const c = input.contextSummary;
  const firstName = c.fullName.split(' ')[0] || 'there';

  // ---- Personal profile & JD gap queries ----
  if (q.includes('gap') || q.includes('missing') || q.includes('jd') || q.includes('job match')) {
    const groundedIn = ['Profile Summary'];
    if (c.latestMatch) {
      groundedIn.push(`JD Match: ${c.latestMatch.jdTitle}`);
      return {
        reply: `Based on your latest analysis for **${c.latestMatch.jdTitle}${c.latestMatch.company ? ` at ${c.latestMatch.company}` : ''}**, you have **${c.latestMatch.evidenced} evidenced match(es)** and **${c.latestMatch.partial} partial match(es)**.\n\n• **Priority gaps:** ${c.latestMatch.gaps.length > 0 ? c.latestMatch.gaps.map((g) => `**${g}**`).join(', ') : 'None flagged right now'}\n• **Strategy:** Convert mandatory gaps into a small working project or adaptive assessment rather than only listing keywords on your resume.`,
        groundedIn,
        suggestedNextActions: [
          'How do I close my top gap fast?',
          'How should I explain partial-match skills in interviews?',
          'What should I focus on this week?',
        ],
      };
    }
    return {
      reply: `You have not analysed a job description yet, so I can't cite role-specific gaps yet.\n\n• Open **Jobs & Gaps** and paste or upload a target JD.\n• Hireable will compare it directly against your **${c.skills.length} skill(s)** and **${c.projectTitles.length} project(s)** and classify every requirement as Evidenced Match, Partial Match, Gap, or Unknown.`,
      groundedIn,
      suggestedNextActions: [
        'What makes a good target JD to start with?',
        'How should I structure my resume without a JD?',
      ],
    };
  }

  if (q.includes('assess') || (q.includes('skill') && (q.includes('my') || q.includes('score') || q.includes('level')))) {
    const groundedIn = ['Skill Catalogue', 'Assessment History'];
    const summary =
      c.assessedSkills.length > 0
        ? c.assessedSkills
            .map((a) => `• **${a.name}**: ${a.score}% (estimated **${a.level}**)`)
            .join('\n')
        : '• No assessments completed yet — start with one primary skill.';
    return {
      reply: `You currently have **${c.skills.length} skill(s)** declared and **${c.assessedSkills.length} assessed skill(s)**:\n\n${summary}\n\nRemember: a single assessment is a directional signal, never definitive proof of competence. Pair assessments with project evidence for stronger credibility.`,
      groundedIn,
      suggestedNextActions: [
        'Which skill should I assess next?',
        'How do adaptive assessments adjust difficulty?',
      ],
    };
  }

  // ---- Technical & CS doubt-solving ----
  if (q.includes('star') || q.includes('behavioral') || q.includes('behavioural') || q.includes('hr question')) {
    return {
      reply: `Use the **STAR framework** to keep behavioral answers crisp and credible (aim for 60–90 seconds):\n\n• **S — Situation:** Brief context (1 sentence).\n• **T — Task:** What you specifically owned.\n• **A — Action:** 2–3 concrete decisions *you* made (say "I", not only "we").\n• **R — Result:** Truthful outcome or what you learned — never invent metrics.\n\n**Tip:** ${c.projectTitles[0] ? `Your project **${c.projectTitles[0]}** is a great anchor for a "challenge overcome" or "ownership" story.` : 'Use a real college project, hackathon, or team blocker as your example.'}`,
      groundedIn: c.projectTitles[0] ? ['Projects'] : ['Interview Guidance'],
      suggestedNextActions: [
        'Help me answer "Tell me about yourself"',
        'How do I answer "What is your biggest weakness?"',
      ],
    };
  }

  if (q.includes('tell me about yourself') || q.includes('self intro') || q.includes('introduce myself')) {
    const role = c.targetRoles[0] || 'software engineering';
    return {
      reply: `Try the **Present → Past → Future** formula (45–60 seconds):\n\n• **Present:** Who you are right now (e.g., "${c.fullName}, a ${c.careerStage.replace('_', ' ')} focusing on ${role}").\n• **Past (Proof):** 1–2 real projects or experiences${c.projectTitles.length ? ` like **${c.projectTitles.slice(0, 2).join('** and **')}**` : ''} highlighting the stack and what you owned.\n• **Future:** Why this specific role fits your next step.\n\nKeep it natural and avoid reading your entire resume line by line.`,
      groundedIn: ['Profile Summary', ...(c.projectTitles.length ? ['Projects'] : [])],
      suggestedNextActions: [
        'How do I explain a project in an interview?',
        'Give me a STAR structure example',
      ],
    };
  }

  if (q.includes('weakness') || q.includes('strength')) {
    return {
      reply: `How to answer **strengths & weaknesses** honestly:\n\n• **Strength:** Pick one backed by evidence (e.g., breaking ambiguous bugs into small tests) and give a 20-second example.\n• **Weakness:** Avoid clichés like "I'm a perfectionist." Pick a real, fixable development area (e.g., rushing into coding before outlining edge cases) and explain the concrete habit you use to improve it.\n\n${c.latestMatch?.gaps.length ? `For technical growth areas, your current JD also flagged **${c.latestMatch.gaps[0]}** — showing an active learning plan turns a gap into maturity.` : ''}`,
      groundedIn: c.latestMatch ? [`JD Match: ${c.latestMatch.jdTitle}`] : ['Interview Guidance'],
      suggestedNextActions: [
        'Help me answer "Tell me about yourself"',
        'What are my top JD gaps?',
      ],
    };
  }

  if (q.includes('big-o') || q.includes('time complexity') || q.includes('dsa') || q.includes('algorithm')) {
    return {
      reply: `Quick **DSA & Time Complexity** cheat sheet:\n\n• **\`O(1)\`** — Hash table lookup, array index access\n• **\`O(log n)\`** — Binary search, balanced BST operations\n• **\`O(n)\`** — Single loop, BFS/DFS traversal, two pointers\n• **\`O(n log n)\`** — Merge sort, Timsort, heap sort\n• **\`O(n²)\`** — Nested loops over all pairs\n\n**Interview habit:** Start with the brute-force approach, state its time/space complexity clearly, then optimize using a HashMap, two pointers, sliding window, or binary search.`,
      groundedIn: ['CS Fundamentals Guide'],
      suggestedNextActions: [
        'Explain SQL vs NoSQL (Firestore)',
        'Explain REST HTTP status codes',
      ],
    };
  }

  if (q.includes('sql') && (q.includes('nosql') || q.includes('firestore') || q.includes('mongo'))) {
    return {
      reply: `**SQL (Relational)** vs **NoSQL (e.g., Cloud Firestore)**:\n\n• **SQL (PostgreSQL, MySQL):** Fixed tables, strong joins, complex aggregations, strict ACID transactions. Ideal for reporting, ledgers, and heavily relational data.\n• **NoSQL (Firestore):** Flexible JSON-like documents, zero joins (denormalize display fields), scales reads horizontally, built-in real-time listeners. Documents are capped at **1 MiB**.\n\n**Rule of thumb:** Pick SQL when query patterns are complex and ad-hoc; pick Firestore when access patterns are well-known and you want serverless real-time sync.`,
      groundedIn: ['CS Fundamentals Guide'],
      suggestedNextActions: [
        'Explain ACID properties simply',
        'Why does Hireable denormalize skill names?',
      ],
    };
  }

  if (q.includes('acid') || q.includes('transaction') || q.includes('dbms')) {
    return {
      reply: `**ACID properties** (think of transferring ₹500 between Bank A and B):\n\n• **Atomicity:** All or nothing — both debit and credit succeed, or both roll back.\n• **Consistency:** Rules and totals remain valid before and after the transaction.\n• **Isolation:** Concurrent transfers don't corrupt each other's intermediate balances.\n• **Durability:** Once committed, the result survives crashes or power loss.`,
      groundedIn: ['CS Fundamentals Guide'],
      suggestedNextActions: [
        'Explain SQL vs NoSQL (Firestore)',
        'Explain REST HTTP status codes',
      ],
    };
  }

  if (q.includes('rest') || q.includes('http') || q.includes('401') || q.includes('403') || q.includes('api')) {
    return {
      reply: `Common **REST & HTTP essentials**:\n\n• **\`GET\`** — Read (safe & idempotent)\n• **\`POST\`** — Create (not idempotent)\n• **\`PUT\`** — Replace resource (idempotent)\n• **\`PATCH\`** — Partial update\n• **\`DELETE\`** — Remove (idempotent)\n\nKey status codes: **\`200\`** OK · **\`201\`** Created · **\`400\`** Bad Request · **\`401\`** Unauthenticated (who are you?) · **\`403\`** Forbidden (no permission) · **\`404\`** Not Found · **\`429\`** Rate limited · **\`500\`** Server error.`,
      groundedIn: ['Backend Fundamentals Guide'],
      suggestedNextActions: [
        'Explain SQL vs NoSQL (Firestore)',
        'How should I explain a backend project?',
      ],
    };
  }

  if (q.includes('project') && (q.includes('explain') || q.includes('present') || q.includes('interview'))) {
    return {
      reply: `Structure any **project walkthrough** in 4 short beats (60–90 seconds):\n\n• **Problem:** What user pain did you solve?\n• **Architecture & Stack:** High-level flow (frontend → API/auth → DB) and *why* you picked it.\n• **Your Hardest Trade-off:** One bug, security decision, or performance issue you solved.\n• **Truthful Impact & Next Step:** What works today and what you'd improve in v2.\n\n${c.projectTitles.length ? `Practice this using **${c.projectTitles[0]}** first.` : 'Add at least one detailed project in **Profile → Projects** to unlock tailored tips.'}`,
      groundedIn: c.projectTitles.length ? ['Projects'] : ['Interview Guidance'],
      suggestedNextActions: [
        'How should I improve my resume bullets?',
        'Give me a STAR structure example',
      ],
    };
  }

  // ---- Resume & ATS ----
  if (q.includes('resume') || q.includes('cv') || q.includes('ats') || q.includes('bullet')) {
    return {
      reply: `How to strengthen your resume **truthfully**:\n\n• **Formula:** *Strong Action Verb + What you built/did + Tool/Method + Honest Outcome or Scope.*\n• **Avoid weak openers:** Replace *"Worked on"*, *"Helped with"*, or *"Responsible for"* with *"Built"*, *"Designed"*, *"Implemented"*, or *"Tested"*.\n• **Zero fabrication:** Never invent percentages or user counts. If you don't know a metric, describe scope clearly (e.g., *"supporting owner-scoped auth and 3 core dashboards"*).\n• **Profile status:** You have **${c.completenessPercent}% completeness** and **${c.projectTitles.length} project(s)**. Open **Resume Studio** to run the internal ATS heuristic (remember: it is a heuristic, not a predictor of any employer's system).`,
      groundedIn: ['Profile Summary', 'Projects'],
      suggestedNextActions: [
        'What are my top JD gaps?',
        'How do I explain a project in an interview?',
      ],
    };
  }

  // ---- Weekly plan & study focus ----
  if (q.includes('next') || q.includes('focus') || q.includes('plan') || q.includes('week') || q.includes('close')) {
    const rec =
      c.completenessPercent < 70
        ? 'Complete missing sections in **Profile** so JD matching sees all your evidence.'
        : c.assessedSkills.length < 2
          ? 'Complete 1–2 adaptive assessments on your primary target skills.'
          : !c.latestMatch
            ? 'Upload a target job description in **Jobs & Gaps** to turn goals into concrete tasks.'
            : `Tackle your **${c.activePlanTasksRemaining} remaining task(s)** in **Prep Plan** targeting **${c.latestMatch.jdTitle}**.`;
    return {
      reply: `Here is a grounded snapshot for **${firstName}** (${c.careerStage.replace('_', ' ')} · targeting **${c.targetRoles.join(', ') || 'roles to be defined'}**):\n\n• Profile completeness: **${c.completenessPercent}%**\n• Skills declared: **${c.skills.length}** (${c.assessedSkills.length} assessed)\n• Active prep tasks remaining: **${c.activePlanTasksRemaining}**\n\n**Recommended focus right now:** ${rec}`,
      groundedIn: ['Profile Completeness', 'Skill Catalogue', 'Preparation Plan'],
      suggestedNextActions: [
        'What are my top JD gaps?',
        'How should I improve my resume?',
        'Give me a STAR structure example',
      ],
    };
  }

  // ---- Platform / Hireable how-to ----
  if (q.includes('hireable') || q.includes('adaptive') || q.includes('how does') || q.includes('privacy')) {
    return {
      reply: `Quick guide to **Hireable**:\n\n• **Adaptive Assessments:** Start near your declared level, raise difficulty on strong answers (≥80%), and lower it when struggling (<45%). Objective MCQs use deterministic keys; descriptive prompts use rubrics.\n• **Evidence-first Matching:** Every JD requirement is labelled **Evidenced Match**, **Partial Match**, **Gap**, or **Unknown** — never a black-box score.\n• **Privacy & Control:** You can export all data as JSON, disable AI analysis, or delete your account from **Privacy & Settings**. Facial inference is never used.\n• **AI Mode:** Currently using the **local fallback assistant** because \`GEMINI_API_KEY\` is not set. Add it to \`.env.local\` for full open-ended Gemini answers!`,
      groundedIn: ['Hireable Product Guide'],
      suggestedNextActions: [
        'What should I focus on this week?',
        'What are my top JD gaps?',
        'Explain Big-O time complexity',
      ],
    };
  }

  // ---- Helpful general catch-all ----
  return {
    reply: `Good question! Right now Hireable is running its **local grounded assistant** (connect \`GEMINI_API_KEY\` in \`.env.local\` to unlock full open-ended Gemini responses for any custom topic).\n\nHere is what I can answer in depth right away:\n• **Your career data:** *"What are my top JD gaps?"*, *"How are my assessed skills?"*, *"What should I focus on this week?"*\n• **Interviews & Resume:** *"Help me with Tell me about yourself"*, *"Explain the STAR method"*, *"How to write honest resume bullets?"*, *"How to explain a project?"*\n• **CS Fundamentals:** *"Explain Big-O"*, *"SQL vs NoSQL (Firestore)"*, *"ACID properties"*, *"REST & HTTP status codes"*`,
    groundedIn: ['Profile Summary', 'Assistant Capabilities'],
    suggestedNextActions: [
      'What are my top JD gaps?',
      'Help me answer "Tell me about yourself"',
      'Explain SQL vs NoSQL (Firestore)',
    ],
  };
}

// ============================================================================
// AI Mock Interview Fallback (PRD Section 7.7)
// ============================================================================

const INTERVIEW_BANKS: Record<InterviewCategory, string[]> = {
  technical: [
    'Walk through the request lifecycle when a user loads a dynamic web dashboard backed by an API and database.',
    'When would you pick a relational SQL database over a NoSQL document store like Cloud Firestore?',
    'Explain how indexing speeds up reads and what trade-offs it introduces on writes.',
    'How do you secure an API so users can only access their own data? Distinguish 401 vs 403.',
    'How would you diagnose and reduce slow latency on a data-heavy endpoint?',
  ],
  coding: [
    'Given an array of integers and a target sum, how would you find two indices summing to the target? State brute-force vs optimal time/space complexity.',
    'How would you detect whether a singly linked list contains a cycle using O(1) extra space?',
    'Describe how to find the first non-repeating character in a string and handle edge cases (empty string, all duplicates).',
    'When would you choose BFS over DFS on a graph or tree problem?',
    'How do you design test cases for a function before declaring your solution complete?',
  ],
  hr: [
    'Introduce yourself without telling your name.',
    'Tell me about your project — what problem did it solve, your stack, and what you personally built.',
    'Why should we hire you over another fresh graduate with similar marks?',
    'Share one real development area you are actively improving and the habit you use to address it.',
    'What questions would you ask the interviewer about success in the first 90 days?',
  ],
  behavioral: [
    'Using STAR, tell me about a time you faced a difficult bug or blocker and how you resolved it.',
    'Describe a disagreement or differing opinion in a team project. What actions did you take?',
    'Tell me about a time you had to learn a new tool or concept quickly under a tight deadline.',
    'Give an example of taking ownership when something was falling through the cracks.',
    'Share a mistake you made in a project and the concrete lesson you applied afterward.',
  ],
  project: [
    'Pick your strongest project: what user problem did it solve, and why did you choose your tech stack?',
    'What was the hardest architectural or debugging trade-off you personally solved in that project?',
    'How did you structure data validation, error handling, or security in that project?',
    'If traffic or users grew 10× tomorrow, which component would break first and why?',
    'What would you change or measure next if you rebuilt v2 of that project?',
  ],
  full_simulation: [
    'Let’s start warmly: introduce yourself and highlight one project that best represents your target role.',
    'Walk through the architecture of that project and explain one key engineering trade-off you made.',
    'Coding walkthrough: how would you find duplicate entries in a large list efficiently, and what edge cases matter?',
    'Technical check: explain ACID transactions and when eventual consistency might be acceptable instead.',
    'Behavioral wrap-up (STAR): share a time you unblocked a team or corrected a mistake responsibly.',
  ],
};

export function fallbackInterviewTurn(input: {
  category: InterviewCategory;
  targetRole: string;
  difficulty: number;
  turnIndex: number;
  previousAnswer?: string;
  primarySkill?: string;
  topProjectTitle?: string;
}): InterviewTurnOutput {
  const bank = INTERVIEW_BANKS[input.category];
  let previousAnswerScore = 0;
  let previousAnswerFeedback = '';
  let adjustedDifficulty = input.difficulty;

  if (input.previousAnswer !== undefined) {
    const words = input.previousAnswer.trim().split(/\s+/).filter(Boolean).length;
    const hasExample = /\b(for example|e\.g\.|because|trade-?off|complexity|result|learned|built)\b/i.test(
      input.previousAnswer
    );
    previousAnswerScore = Math.max(25, Math.min(90, 32 + Math.min(38, words * 0.9) + (hasExample ? 14 : 0)));
    previousAnswerScore = Math.round(previousAnswerScore);
    if (previousAnswerScore >= 78) adjustedDifficulty = Math.min(5, input.difficulty + 1);
    else if (previousAnswerScore < 45) adjustedDifficulty = Math.max(1, input.difficulty - 1);

    previousAnswerFeedback =
      previousAnswerScore >= 75
        ? 'Clear, structured response with useful reasoning. Consider quantifying scope truthfully or mentioning one edge case.'
        : previousAnswerScore >= 50
          ? 'Solid direction. Deepen your answer with a concrete example, trade-off, or complexity analysis.'
          : 'Good start — try expanding to 3–4 focused sentences covering your reasoning, exact actions, and a concrete example.';
  }

  let nextQuestion = bank[input.turnIndex % bank.length];
  if (input.turnIndex === 0 && input.category === 'project' && input.topProjectTitle) {
    nextQuestion = `Walk me through **${input.topProjectTitle}**: what problem does it solve, why did you choose that stack, and what did you personally build?`;
  } else if (input.turnIndex === 1 && input.primarySkill && input.category === 'technical') {
    nextQuestion = `Focusing on **${input.primarySkill}** for a ${input.targetRole} role: explain a common pitfall or trade-off you watch out for when using it in production.`;
  }

  return {
    nextQuestion,
    isFollowUp: input.turnIndex > 0 && previousAnswerScore > 0 && input.turnIndex % 2 === 1,
    adjustedDifficulty,
    previousAnswerScore,
    previousAnswerFeedback,
    dimensionFocus: input.category === 'hr' || input.category === 'behavioral' ? 'Answer Structure (STAR)' : 'Technical Depth & Clarity',
  };
}

export function fallbackInterviewReport(input: {
  category: InterviewCategory;
  targetRole: string;
  transcript: Array<{ question: string; answer: string; score: number }>;
}): InterviewReportOutput {
  const scores = input.transcript.map((t) => t.score || 60);
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 60;
  const totalWords = input.transcript
    .map((t) => t.answer.trim().split(/\s+/).filter(Boolean).length)
    .reduce((a, b) => a + b, 0);
  const avgWords = input.transcript.length ? totalWords / input.transcript.length : 0;

  return {
    overallScore: avg,
    dimensions: {
      technicalAccuracy: Math.min(95, Math.max(30, avg + (input.category === 'technical' ? 0 : 2))),
      relevance: Math.min(95, Math.max(35, avg + 4)),
      depth: Math.min(95, Math.max(25, avgWords >= 40 ? avg + 3 : avg - 8)),
      communicationClarity: Math.min(95, Math.max(35, avgWords >= 20 && avgWords <= 140 ? avg + 5 : avg - 3)),
      answerStructure: Math.min(95, Math.max(30, avgWords >= 30 ? avg + 2 : avg - 5)),
    },
    strengths: [
      `Completed ${input.transcript.length} structured ${input.category.replace('_', ' ')} question(s) for ${input.targetRole}.`,
      avgWords >= 30
        ? 'Provided sufficient detail to communicate reasoning.'
        : 'Kept answers concise — ready to expand with examples.',
    ],
    weaknesses: [
      avgWords < 30
        ? 'Several responses were brief; add one real example or trade-off per answer.'
        : 'Tighten transitions between context, personal actions, and measurable or truthful outcomes.',
    ],
    recommendations: [
      'State your high-level approach first, then drill into details, edge cases, and trade-offs.',
      'Anchor behavioral and project answers in verifiable work from your Hireable profile.',
      'Retry a higher-difficulty round after reviewing weak dimensions.',
    ],
    exampleStructure:
      input.category === 'hr' || input.category === 'behavioral'
        ? 'STAR: Situation (1 sentence) → Task (your responsibility) → Action (2–3 concrete steps you took) → Result (truthful outcome or lesson learned).'
        : 'Technical: Core Answer (1–2 sentences) → How/Why it works → Practical Example or Complexity → Trade-off / Edge case.',
    recommendedPractice: [
      'Review core CS & REST fundamentals in Prep Plan',
      'Take an adaptive skill assessment on your lowest-evidenced mandatory skill',
      'Refine project highlights in Resume Studio',
    ],
  };
}

export function fallbackEvaluateHRVoice(input: {
  question: string;
  targetRole: string;
  candidateName?: string;
  transcript: string;
  metrics: SpeechDeliveryMetrics;
}): HRVoiceEvalOutput {
  const m = input.metrics;
  const lower = input.transcript.toLowerCase();
  const qLower = input.question.toLowerCase();
  const hasBlame = /\b(fault|useless|lazy|terrible teammate|blamed|worst manager)\b/i.test(lower);
  const hasCliche = /\b(perfectionist|work too hard|no weakness|don't have any weakness)\b/i.test(lower);

  // Check negative constraint: "without telling your name"
  const forbidsName = qLower.includes('without') && qLower.includes('name');
  const firstName = (input.candidateName || '').trim().split(/\s+/)[0]?.toLowerCase();
  const saidMyNameIs = /\b(my name is|i am called|this is)\s+[a-z]{2,}/i.test(lower);
  const saidOwnName =
    Boolean(firstName && firstName.length >= 2) &&
    new RegExp(`\\b${firstName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower);
  const violatedNoNameRule = forbidsName && (saidMyNameIs || saidOwnName);

  // Check project prompt coverage
  const isProjectQ = qLower.includes('project');
  const mentionedStackOrRole = /\b(built|created|developed|api|database|frontend|backend|react|python|node|sql|firebase|problem|user)\b/i.test(
    lower
  );

  const correctnessScore = Math.max(
    20,
    Math.min(
      95,
      Math.round(
        (m.wordCount >= 35 ? 62 : m.wordCount >= 18 ? 46 : 28) +
          m.starScore * 7 -
          (hasBlame ? 18 : 0) -
          (hasCliche ? 12 : 0) -
          (violatedNoNameRule ? 22 : 0) +
          (isProjectQ && mentionedStackOrRole ? 8 : 0)
      )
    )
  );
  const clarityScore = Math.max(
    25,
    Math.min(
      95,
      Math.round(
        82 -
          Math.min(28, m.fillerCount * 5) -
          (m.paceLabel === 'too_fast' ? 10 : m.paceLabel === 'too_slow' ? 6 : 0)
      )
    )
  );
  const ownershipScore = Math.max(
    30,
    Math.min(
      95,
      Math.round(
        (m.ownershipRatio >= 50 ? 78 : m.ownershipRatio >= 30 ? 60 : 45) -
          Math.min(18, m.hedgeCount * 6)
      )
    )
  );
  const structureScore = Math.max(25, Math.min(95, 35 + m.starScore * 15));
  const professionalismScore = Math.max(
    30,
    Math.min(96, 86 - (hasBlame ? 28 : 0) - (hasCliche ? 10 : 0) - (m.concisenessLabel === 'long' ? 8 : 0))
  );

  const whatWentWell: string[] = [];
  if (m.paceLabel === 'ideal') {
    whatWentWell.push(`Comfortable speaking pace (${m.wordsPerMinute} WPM) — easy for an HR interviewer to follow.`);
  }
  if (m.fillerCount <= 1) {
    whatWentWell.push('Clean delivery with minimal filler words.');
  }
  if (m.ownershipRatio >= 55 && m.iCount > 0) {
    whatWentWell.push(`Clear personal ownership ("I" used ${m.iCount} time(s) vs "we" ${m.weCount} time(s)).`);
  }
  if (m.starScore >= 3) {
    whatWentWell.push(`Solid answer flow — hit ${m.starScore}/4 STAR structure cues.`);
  }
  if (whatWentWell.length === 0) {
    whatWentWell.push('You completed a live spoken attempt — repeating once with the outline below builds fluency fast.');
  }

  const behaviorSuggestions: string[] = [];
  if (violatedNoNameRule) {
    behaviorSuggestions.push(
      'You accidentally mentioned your name! Re-try starting straight with your role/focus (e.g. "I am a final-year CS student focused on building…") to prove you listened closely to the HR constraint.'
    );
  }
  if (forbidsName && !violatedNoNameRule) {
    whatWentWell.push('Followed the negative constraint cleanly — introduced yourself without stating your name.');
  }
  if (isProjectQ && !mentionedStackOrRole) {
    behaviorSuggestions.push(
      'Include the problem solved, the tools/stack used, and one concrete challenge you personally resolved.'
    );
  }
  if (m.fillerCount >= 2) {
    const top = m.fillerBreakdown.slice(0, 2).map((f) => `"${f.phrase}" (${f.count}×)`).join(', ');
    behaviorSuggestions.push(`Swap filler phrases (${top}) with a calm 1-second silent pause while thinking.`);
  }
  if (m.paceLabel === 'too_fast') {
    behaviorSuggestions.push(`Slow down slightly from ${m.wordsPerMinute} WPM toward ~130 WPM and breathe between STAR sections.`);
  } else if (m.paceLabel === 'too_slow') {
    behaviorSuggestions.push('Connect sentences smoothly with brief transitions ("First… Then… As a result…") to keep momentum.');
  }
  if (m.weCount > m.iCount && m.weCount > 0) {
    behaviorSuggestions.push(`Say what *you* personally owned before using "we" (currently ${m.iCount} "I" vs ${m.weCount} "we").`);
  }
  if (m.hedgeCount > 0) {
    behaviorSuggestions.push(`Replace uncertain hedges (${m.hedgesFound.slice(0, 2).join(', ')}) with direct statements grounded in what you actually did.`);
  }
  if (!m.starSignals.result) {
    behaviorSuggestions.push('Close with a crisp, truthful outcome or lesson learned — interviewers remember how your story ends.');
  }
  if (m.concisenessLabel === 'too_brief') {
    behaviorSuggestions.push('Aim for 35–90 seconds (~70–160 words) so your answer shows context and reasoning.');
  } else if (m.concisenessLabel === 'long') {
    behaviorSuggestions.push('Trim background setup to 1 sentence so your answer stays within ~90 seconds.');
  }
  if (hasBlame) {
    behaviorSuggestions.push('Reframe teammate friction neutrally — focus on your constructive communication and resolution, never blame.');
  }
  if (hasCliche) {
    behaviorSuggestions.push('Avoid clichés like "perfectionist" — share a real, fixable habit and what you are actively doing to improve it.');
  }

  // Natural, human spoken HR reaction (read aloud right after the user finishes speaking)
  let hrSpokenReply = '';
  let shouldRetry = false;
  if (m.wordCount < 8) {
    hrSpokenReply = "Sorry, I didn't quite catch that — could you come again and share a fuller answer?";
    shouldRetry = true;
  } else if (violatedNoNameRule) {
    hrSpokenReply = "Aha, you slipped your name in there! Let's try once more — introduce yourself without telling me your name.";
    shouldRetry = true;
  } else if (m.wordCount < 22) {
    hrSpokenReply = "I'm listening, though that was a bit short — could you come again with a little more detail or an example?";
    shouldRetry = true;
  } else if (hasBlame) {
    hrSpokenReply = "Thanks for sharing that. I'd love to hear how you personally helped resolve it constructively — want to try rephrasing that?";
    shouldRetry = true;
  } else if (correctnessScore >= 75) {
    hrSpokenReply = isProjectQ
      ? "That was a really clear walkthrough of your project, thank you! Review the tips below whenever you're ready for the next question."
      : "Thank you, that sounded composed and well structured! Check the coaching notes below, then we can move on.";
  } else {
    hrSpokenReply =
      "Thanks for answering! That's a good start — take a quick look at the behaviour tips below, and feel free to re-record or move to the next question.";
  }

  return {
    correctnessScore,
    clarityScore,
    ownershipScore,
    structureScore,
    professionalismScore,
    verdict:
      correctnessScore >= 75
        ? `Strong HR response for ${input.targetRole}. Small delivery tweaks will make it sound even more composed.`
        : correctnessScore >= 52
          ? 'Solid direction — tighten structure and personal ownership to make your answer interview-ready.'
          : 'Needs a bit more substance and structure. Re-record once using the outline below.',
    addressedQuestion: m.wordCount >= 18 && !violatedNoNameRule,
    hrSpokenReply,
    shouldRetry,
    whatWentWell,
    behaviorSuggestions:
      behaviorSuggestions.length > 0
        ? behaviorSuggestions
        : ['Try varying your tone gently on key takeaways and keeping a 1-second pause before answering.'],
    deliveryTip: m.paceAdvice,
    improvedOutline: forbidsName
      ? 'No-Name Intro: Current focus/degree (1 sentence) → 1–2 real skills/projects you built → Why this target role excites you (skip your name completely!).'
      : isProjectQ
        ? 'Project Walkthrough: Problem solved → Tech stack & architecture → Hardest trade-off YOU fixed → Truthful outcome / what you’d build in v2.'
        : 'STAR: Situation (1 sentence context) → Task (what you owned) → Action (2–3 concrete "I" steps, neutral tone) → Result (truthful outcome or lesson learned).',
  };
}
