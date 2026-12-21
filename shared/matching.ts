import { findSkillByText, getRelatedSkills } from './skill-catalogue';
import type {
  CareerWorkspace,
  JDRequirement,
  MatchResult,
  MatchStatus,
  RequirementMatchItem,
} from './types';

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function tokenOverlap(needle: string, haystack: string): boolean {
  const n = normalize(needle);
  const h = normalize(haystack);
  if (!n || !h) return false;
  if (h.includes(n)) return true;
  const words = n.split(' ').filter((w) => w.length >= 3);
  if (words.length === 0) return false;
  const matched = words.filter((w) => h.includes(w));
  return matched.length >= Math.ceil(words.length * 0.65);
}

/**
 * Deterministic, transparent evidence-based JD matching engine (PRD Section 7.5).
 * Every requirement is classed as: evidenced_match | partial_match | gap | unknown.
 */
export function matchJDToWorkspace(
  workspace: Pick<
    CareerWorkspace,
    'profile' | 'education' | 'experience' | 'projects' | 'certifications' | 'userSkills' | 'evidence' | 'skillEvaluations'
  >,
  jd: {
    id: string;
    ownerUid: string;
    title: string;
    company: string;
    requirements: JDRequirement[];
  }
): MatchResult {
  const relevantProjectTitles = new Set<string>();
  const transferableSkills = new Set<string>();

  const experienceBlob = workspace.experience
    .map((e) => `${e.role} ${e.company} ${e.bullets.join(' ')}`)
    .join(' | ');
  const projectBlob = workspace.projects
    .map((p) => `${p.title} ${p.description} ${p.highlights.join(' ')}`)
    .join(' | ');
  const certBlob = workspace.certifications.map((c) => `${c.name} ${c.issuer}`).join(' | ');
  const eduBlob = workspace.education
    .map((e) => `${e.degree} ${e.fieldOfStudy} ${e.institution} ${e.highlights.join(' ')}`)
    .join(' | ');

  const items: RequirementMatchItem[] = jd.requirements.map((req) => {
    const resolvedSkill =
      (req.linkedSkillId
        ? workspace.userSkills.find((s) => s.skillId === req.linkedSkillId)
        : undefined) ??
      workspace.userSkills.find((s) => {
        const catalogSkill = findSkillByText(req.label);
        if (catalogSkill && catalogSkill.id === s.skillId) return true;
        return normalize(s.skillName) === normalize(req.label) || tokenOverlap(req.label, s.skillName);
      });

    const evidenceSources: string[] = [];
    let status: MatchStatus = 'gap';
    let explanation = '';
    let suggestedAction = '';

    // Check Education requirement
    if (req.category === 'education') {
      if (workspace.education.length === 0) {
        status = 'gap';
        explanation = 'No education records added to your profile yet.';
        suggestedAction = 'Add your degree and institution in Profile → Education.';
      } else if (tokenOverlap(req.label, eduBlob) || eduBlob.toLowerCase().includes('b.tech') || eduBlob.toLowerCase().includes('bachelor') || eduBlob.toLowerCase().includes('computer')) {
        status = 'evidenced_match';
        evidenceSources.push(`Education: ${workspace.education[0].degree}`);
        explanation = `Supported by your listed education record (${workspace.education[0].degree}).`;
        suggestedAction = 'Keep dates, coursework, and academic highlights current.';
      } else {
        status = 'unknown';
        evidenceSources.push(`Education: ${workspace.education[0].degree}`);
        explanation = 'Education requirement phrasing needs manual review against your degree.';
        suggestedAction = 'Confirm whether your degree or equivalent coursework meets this criterion.';
      }
    }
    // Check Experience requirement
    else if (req.category === 'experience') {
      if (workspace.experience.length > 0) {
        const hasMatch = tokenOverlap(req.label, experienceBlob);
        if (hasMatch) {
          status = 'evidenced_match';
          evidenceSources.push(`Experience: ${workspace.experience[0].role}`);
          explanation = 'Directly reflected in your work/internship experience records.';
          suggestedAction = 'Quantify your impact truthfully inside Resume Studio.';
        } else {
          status = 'partial_match';
          evidenceSources.push(`${workspace.experience.length} experience record(s)`);
          explanation = 'You have experience entries, but none explicitly mention this exact requirement.';
          suggestedAction = 'Add concrete bullets describing relevant work if you performed it.';
        }
      } else if (workspace.projects.length > 0) {
        status = 'partial_match';
        evidenceSources.push(`${workspace.projects.length} project(s)`);
        explanation = 'No formal job experience matches yet, though projects may partially demonstrate readiness.';
        suggestedAction = 'Highlight hands-on project deliverables and consider targeted internships.';
      } else {
        status = 'gap';
        explanation = 'No experience or project evidence yet.';
        suggestedAction = 'Add internships, freelance work, or portfolio projects to your profile.';
      }
    }
    // Check Responsibility / Domain (often contextual)
    else if (req.category === 'responsibility' || req.category === 'domain') {
      const matchedExp = workspace.experience.find((e) =>
        tokenOverlap(req.label, `${e.role} ${e.bullets.join(' ')}`)
      );
      const matchedProj = workspace.projects.find((p) =>
        tokenOverlap(req.label, `${p.title} ${p.description} ${p.highlights.join(' ')}`)
      );
      if (matchedExp || matchedProj) {
        status = 'evidenced_match';
        if (matchedExp) evidenceSources.push(`Experience: ${matchedExp.role} at ${matchedExp.company}`);
        if (matchedProj) {
          evidenceSources.push(`Project: ${matchedProj.title}`);
          relevantProjectTitles.add(matchedProj.title);
        }
        explanation = 'Backed by matching project or experience descriptions.';
        suggestedAction = 'Feature this item prominently in your tailored resume version.';
      } else {
        status = 'unknown';
        explanation = 'Contextual responsibility not directly stated in your profile — verify if you have transferable examples.';
        suggestedAction = 'Review whether an existing project covers this or plan a small showcase task.';
      }
    }
    // Check Skill & Soft Skill requirements
    else {
      const matchedProjects = workspace.projects.filter(
        (p) =>
          (resolvedSkill && p.linkedSkillIds.includes(resolvedSkill.skillId)) ||
          tokenOverlap(req.label, `${p.title} ${p.description} ${p.highlights.join(' ')}`)
      );
      const matchedExp = workspace.experience.filter(
        (e) =>
          (resolvedSkill && e.linkedSkillIds.includes(resolvedSkill.skillId)) ||
          tokenOverlap(req.label, `${e.role} ${e.bullets.join(' ')}`)
      );
      const matchedCerts = workspace.certifications.filter(
        (c) =>
          (resolvedSkill && c.linkedSkillIds.includes(resolvedSkill.skillId)) ||
          tokenOverlap(req.label, `${c.name} ${c.issuer}`)
      );
      const evals = resolvedSkill
        ? workspace.skillEvaluations.filter((ev) => ev.skillId === resolvedSkill.skillId)
        : [];
      const bestEval = evals.sort((a, b) => b.score - a.score)[0];
      const linkedEvidence = resolvedSkill
        ? workspace.evidence.filter(
            (ev) => ev.approvalStatus === 'approved' && ev.linkedSkillIds.includes(resolvedSkill.skillId)
          )
        : [];

      for (const p of matchedProjects) {
        evidenceSources.push(`Project: ${p.title}`);
        relevantProjectTitles.add(p.title);
      }
      for (const e of matchedExp) {
        evidenceSources.push(`Experience: ${e.role} (${e.company})`);
      }
      for (const c of matchedCerts) {
        evidenceSources.push(`Certification: ${c.name}`);
      }
      if (bestEval) {
        evidenceSources.push(`Assessment: ${bestEval.score}% (${bestEval.estimatedLevel})`);
      }
      for (const ev of linkedEvidence) {
        evidenceSources.push(`Evidence: ${ev.title}`);
      }

      const strongAssessment = bestEval && bestEval.score >= 65;
      const hasNonSelfEvidence =
        matchedProjects.length > 0 ||
        matchedExp.length > 0 ||
        matchedCerts.length > 0 ||
        linkedEvidence.length > 0;

      if (resolvedSkill && (strongAssessment || (hasNonSelfEvidence && evidenceSources.length >= 2) || (matchedExp.length > 0))) {
        status = 'evidenced_match';
        explanation = `Strong signal backed by ${evidenceSources.length} evidence source(s).`;
        suggestedAction = bestEval
          ? 'Keep evidence fresh and highlight this strength in your resume.'
          : 'Take a quick adaptive assessment to add an independent skill signal.';
      } else if (resolvedSkill || hasNonSelfEvidence || tokenOverlap(req.label, certBlob)) {
        status = 'partial_match';
        if (resolvedSkill && evidenceSources.length === 0) {
          evidenceSources.push(`Self-declared skill: ${resolvedSkill.proficiency}`);
          explanation = 'Skill is self-declared in your catalogue, but lacks project, experience, or assessment evidence.';
          suggestedAction = `Complete an adaptive assessment or link a project demonstrating ${resolvedSkill.skillName}.`;
        } else {
          explanation = 'Some supporting signal exists, but additional depth or stronger evidence is recommended.';
          suggestedAction = `Strengthen ${req.label} with a focused project milestone or higher-difficulty assessment.`;
        }
      } else {
        // Check related/prerequisite transferable skills
        const catalogSkill = findSkillByText(req.label);
        let relatedMatch: string | undefined;
        if (catalogSkill) {
          const rels = getRelatedSkills(catalogSkill.id);
          for (const r of rels) {
            const owned = workspace.userSkills.find((us) => us.skillId === r.skill.id);
            if (owned) {
              relatedMatch = owned.skillName;
              transferableSkills.add(`${owned.skillName} → ${req.label}`);
              break;
            }
          }
        }
        status = 'gap';
        explanation = relatedMatch
          ? `Not yet in your profile, though your background in ${relatedMatch} is a helpful transferable foundation.`
          : 'No skill declaration or supporting evidence found in your profile.';
        suggestedAction = `Add ${req.label} to your learning plan, practice fundamentals, and build one verifiable mini-project.`;
      }
    }

    const basePriority = req.priority === 'mandatory' ? 70 : 35;
    const statusWeight =
      status === 'gap' ? 30 : status === 'partial_match' ? 18 : status === 'unknown' ? 12 : 0;
    const priorityScore = Math.min(100, basePriority + statusWeight);

    return {
      requirementId: req.id,
      label: req.label,
      category: req.category,
      priority: req.priority,
      status,
      evidenceSources,
      explanation,
      priorityScore,
      suggestedAction,
    };
  });

  const summary = {
    evidencedMatch: items.filter((i) => i.status === 'evidenced_match').length,
    partialMatch: items.filter((i) => i.status === 'partial_match').length,
    gap: items.filter((i) => i.status === 'gap').length,
    unknown: items.filter((i) => i.status === 'unknown').length,
    total: items.length,
  };

  const priorityGaps = [...items]
    .filter((i) => i.status === 'gap' || (i.status === 'partial_match' && i.priority === 'mandatory'))
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 6)
    .map((i) => i.label);

  const preparationAreas = Array.from(
    new Set(
      items
        .filter((i) => i.status !== 'evidenced_match')
        .map((i) => {
          if (i.category === 'skill') return 'Core technical skills & assessments';
          if (i.category === 'soft_skill') return 'Structured behavioral & HR stories (STAR)';
          if (i.category === 'experience') return 'Hands-on project & portfolio evidence';
          if (i.category === 'responsibility') return 'Role-aligned project framing';
          return 'Profile & evidence review';
        })
    )
  );

  return {
    id: `match-${Date.now()}`,
    ownerUid: jd.ownerUid,
    jdId: jd.id,
    jdTitle: jd.title,
    company: jd.company,
    items,
    summary,
    relevantProjectTitles: Array.from(relevantProjectTitles),
    transferableSkills: Array.from(transferableSkills),
    priorityGaps,
    preparationAreas,
    createdAt: new Date().toISOString(),
  };
}
