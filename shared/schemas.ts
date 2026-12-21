import { z } from 'zod';

// ============================================================================
// Enums & Primitives (aligned with Hireable PRD v1.1 / v1.2 Section 7 & 9)
// ============================================================================

export const ProficiencyLevelSchema = z.enum([
  'beginner',
  'basic',
  'intermediate',
  'advanced',
  'expert',
]);

export const SkillClassificationSchema = z.enum(['primary', 'secondary']);

export const InterestLevelSchema = z.enum(['low', 'medium', 'high']);

export const EvidenceSourceTypeSchema = z.enum([
  'project',
  'experience',
  'certification',
  'github',
  'linkedin_export',
  'portfolio',
  'assessment',
  'manual',
]);

export const ApprovalStatusSchema = z.enum(['pending', 'approved', 'rejected']);

export const MatchStatusSchema = z.enum([
  'evidenced_match',
  'partial_match',
  'gap',
  'unknown',
]);

export const AssessmentQuestionTypeSchema = z.enum([
  'mcq',
  'descriptive',
  'scenario',
]);

export const WorkArrangementSchema = z.enum([
  'onsite',
  'hybrid',
  'remote',
  'unspecified',
]);

export const RequirementPrioritySchema = z.enum(['mandatory', 'preferred']);

export const RequirementCategorySchema = z.enum([
  'skill',
  'experience',
  'education',
  'responsibility',
  'domain',
  'soft_skill',
]);

export const ConfidenceLevelSchema = z.enum(['low', 'medium', 'high']);

export const ProfileSectionIdSchema = z.enum([
  'summary',
  'education',
  'experience',
  'projects',
  'skills',
  'certifications',
  'achievements',
]);

// ============================================================================
// AI Transparency Metadata (PRD Principle 3 & Architecture Principles)
// ============================================================================

export const AIMetadataSchema = z.object({
  provider: z.enum(['gemini', 'fallback', 'deterministic']),
  model: z.string(),
  promptVersion: z.string(),
  generatedAt: z.string(),
  isFallback: z.boolean().default(false),
  note: z.string().optional(),
});

// ============================================================================
// Firestore Document Schemas: users/{uid} & owner-scoped subcollections
// ============================================================================

export const PrivacySettingsSchema = z.object({
  profileVisibility: z.enum(['private', 'link_only']).default('private'),
  allowAiAnalysis: z.boolean().default(true),
  allowExternalEvidenceSync: z.boolean().default(false),
  videoConsentGiven: z.boolean().default(false),
  acceptedPrivacyVersion: z.string().default('1.0'),
  acceptedAt: z.string().optional(),
});

export const NotificationPreferencesSchema = z.object({
  frequency: z.enum(['daily', 'weekly', 'off']).default('weekly'),
  preparationReminders: z.boolean().default(true),
  assessmentReminders: z.boolean().default(true),
  goalMilestones: z.boolean().default(true),
  profileUpdateReminders: z.boolean().default(true),
});

export const UserProfileSchema = z.object({
  uid: z.string(),
  email: z.string().email().or(z.literal('')),
  fullName: z.string().min(1).max(120),
  headline: z.string().max(180).default(''),
  summary: z.string().max(1200).default(''),
  phone: z.string().max(32).default(''),
  location: z.string().max(120).default(''),
  linkedinUrl: z.string().max(240).default(''),
  githubUrl: z.string().max(240).default(''),
  portfolioUrl: z.string().max(240).default(''),
  careerStage: z
    .enum(['student', 'fresh_graduate', 'early_career'])
    .default('student'),
  targetRoles: z.array(z.string()).default([]),
  targetIndustries: z.array(z.string()).default([]),
  preferredLocations: z.array(z.string()).default([]),
  sectionOrder: z
    .array(ProfileSectionIdSchema)
    .default([
      'summary',
      'education',
      'experience',
      'projects',
      'skills',
      'certifications',
      'achievements',
    ]),
  hiddenSections: z.array(ProfileSectionIdSchema).default([]),
  privacy: PrivacySettingsSchema.default({}),
  notifications: NotificationPreferencesSchema.default({}),
  onboardingCompleted: z.boolean().default(false),
  isDemo: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const EducationRecordSchema = z.object({
  id: z.string(),
  institution: z.string().min(1),
  degree: z.string().min(1),
  fieldOfStudy: z.string().default(''),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  isCurrent: z.boolean().default(false),
  grade: z.string().default(''),
  highlights: z.array(z.string()).default([]),
});

export const ExperienceRecordSchema = z.object({
  id: z.string(),
  company: z.string().min(1),
  role: z.string().min(1),
  employmentType: z
    .enum(['full_time', 'internship', 'part_time', 'freelance', 'volunteer'])
    .default('internship'),
  location: z.string().default(''),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  isCurrent: z.boolean().default(false),
  bullets: z.array(z.string()).default([]),
  linkedSkillIds: z.array(z.string()).default([]),
});

export const ProjectRecordSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  role: z.string().default(''),
  description: z.string().default(''),
  url: z.string().default(''),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  highlights: z.array(z.string()).default([]),
  linkedSkillIds: z.array(z.string()).default([]),
});

export const CertificationRecordSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  issuer: z.string().default(''),
  issueDate: z.string().default(''),
  credentialId: z.string().default(''),
  credentialUrl: z.string().default(''),
  linkedSkillIds: z.array(z.string()).default([]),
});

export const AchievementRecordSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  category: z
    .enum(['academic', 'hackathon', 'award', 'extracurricular', 'leadership', 'other'])
    .default('academic'),
  date: z.string().default(''),
  description: z.string().default(''),
});

// users/{uid}/userSkills/{skillId} — denormalised skillName & categoryName
export const UserSkillSchema = z.object({
  skillId: z.string(),
  skillName: z.string(),
  categoryId: z.string(),
  categoryName: z.string(),
  isCustom: z.boolean().default(false),
  proficiency: ProficiencyLevelSchema.default('beginner'),
  yearsExperience: z.number().min(0).max(50).default(0),
  lastUsedDate: z.string().default(''),
  classification: SkillClassificationSchema.default('secondary'),
  interest: InterestLevelSchema.default('medium'),
  evidenceIds: z.array(z.string()).default([]),
  latestAssessmentScore: z.number().min(0).max(100).optional(),
  latestAssessedLevel: ProficiencyLevelSchema.optional(),
  assessmentCount: z.number().int().min(0).default(0),
  updatedAt: z.string(),
});

export const EvidenceRecordSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  sourceType: EvidenceSourceTypeSchema,
  sourceUrl: z.string().default(''),
  summary: z.string().default(''),
  approvalStatus: ApprovalStatusSchema.default('approved'),
  linkedSkillIds: z.array(z.string()).default([]),
  createdAt: z.string(),
});

// users/{uid}/externalAccounts/{provider} — metadata ONLY, never OAuth tokens
export const ExternalProviderSchema = z.enum([
  'google',
  'github',
  'linkedin',
  'portfolio',
]);

export const ExternalAccountSchema = z.object({
  provider: ExternalProviderSchema,
  status: z.enum(['connected', 'disconnected', 'pending']).default('connected'),
  method: z
    .enum(['firebase_oauth', 'public_api', 'export_upload', 'manual_url'])
    .default('firebase_oauth'),
  displayName: z.string().default(''),
  username: z.string().default(''),
  email: z.string().default(''),
  profileUrl: z.string().default(''),
  scopes: z.array(z.string()).default([]),
  importedItemsCount: z.number().int().min(0).default(0),
  connectedAt: z.string(),
  lastSyncedAt: z.string().optional(),
  note: z.string().default(''),
});

// ============================================================================
// Global Catalogue & Assessment Schemas
// ============================================================================

export const SkillCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
});

export const SkillSchema = z.object({
  id: z.string(),
  name: z.string(),
  categoryId: z.string(),
  aliases: z.array(z.string()).default([]),
  description: z.string().default(''),
});

export const SkillRelationshipSchema = z.object({
  id: z.string(),
  fromSkillId: z.string(),
  toSkillId: z.string(),
  type: z.enum(['prerequisite', 'related', 'builds_into']),
  note: z.string().default(''),
});

export const QuestionSchema = z.object({
  id: z.string(),
  skillId: z.string(),
  categoryId: z.string(),
  type: AssessmentQuestionTypeSchema,
  difficulty: z.number().int().min(1).max(5),
  prompt: z.string(),
  options: z.array(z.string()).optional(),
  correctOptionIndex: z.number().int().optional(),
  rubricKeywords: z.array(z.string()).optional(),
  rubricGuidance: z.string().optional(),
  explanation: z.string(),
  followUpHint: z.string().optional(),
});

export const AssessmentResponseItemSchema = z.object({
  questionId: z.string(),
  questionType: AssessmentQuestionTypeSchema,
  difficulty: z.number().int().min(1).max(5),
  prompt: z.string(),
  userAnswer: z.string(),
  isCorrect: z.boolean().optional(),
  score: z.number().min(0).max(100),
  feedback: z.string(),
  strengths: z.array(z.string()).default([]),
  gaps: z.array(z.string()).default([]),
  aiMeta: AIMetadataSchema.optional(),
});

export const SkillEvaluationSchema = z.object({
  id: z.string(),
  skillId: z.string(),
  skillName: z.string(),
  targetRole: z.string().default(''),
  declaredLevel: ProficiencyLevelSchema,
  estimatedLevel: ProficiencyLevelSchema,
  score: z.number().min(0).max(100),
  confidence: ConfidenceLevelSchema,
  coverageSummary: z.string(),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  recommendations: z.array(z.string()).default([]),
  responses: z.array(AssessmentResponseItemSchema).default([]),
  disclaimer: z
    .string()
    .default('Single assessments are a directional signal, never definitive proof of competence.'),
  completedAt: z.string(),
  aiMeta: AIMetadataSchema,
});

// ============================================================================
// Job Description Intelligence & Match Results
// ============================================================================

export const JDRequirementSchema = z.object({
  id: z.string(),
  label: z.string().min(1),
  category: RequirementCategorySchema,
  priority: RequirementPrioritySchema,
  linkedSkillId: z.string().optional(),
  notes: z.string().default(''),
});

export const JobDescriptionSchema = z.object({
  id: z.string(),
  ownerUid: z.string(),
  title: z.string().min(1),
  company: z.string().default(''),
  location: z.string().default(''),
  workArrangement: WorkArrangementSchema.default('unspecified'),
  experienceRequirement: z.string().default(''),
  educationRequirement: z.string().default(''),
  rawText: z.string(),
  sourceFileName: z.string().optional(),
  recruitmentStages: z.array(z.string()).default([]),
  requirements: z.array(JDRequirementSchema).default([]),
  reviewedByUser: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
  aiMeta: AIMetadataSchema,
});

export const RequirementMatchItemSchema = z.object({
  requirementId: z.string(),
  label: z.string(),
  category: RequirementCategorySchema,
  priority: RequirementPrioritySchema,
  status: MatchStatusSchema,
  evidenceSources: z.array(z.string()).default([]),
  explanation: z.string(),
  priorityScore: z.number().min(0).max(100),
  suggestedAction: z.string(),
});

export const MatchResultSchema = z.object({
  id: z.string(),
  ownerUid: z.string(),
  jdId: z.string(),
  jdTitle: z.string(),
  company: z.string().default(''),
  items: z.array(RequirementMatchItemSchema),
  summary: z.object({
    evidencedMatch: z.number().int().min(0),
    partialMatch: z.number().int().min(0),
    gap: z.number().int().min(0),
    unknown: z.number().int().min(0),
    total: z.number().int().min(0),
  }),
  relevantProjectTitles: z.array(z.string()).default([]),
  transferableSkills: z.array(z.string()).default([]),
  priorityGaps: z.array(z.string()).default([]),
  preparationAreas: z.array(z.string()).default([]),
  createdAt: z.string(),
});

// ============================================================================
// Preparation Plan & Recruitment Practice
// ============================================================================

export const PrepTaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  area: z.enum(['skill_gap', 'project_evidence', 'aptitude', 'technical', 'hr', 'resume']),
  priority: z.enum(['high', 'medium', 'low']),
  weekNumber: z.number().int().min(1).max(12),
  estimatedHours: z.number().min(0.5).max(40),
  rationale: z.string(),
  actionSteps: z.array(z.string()).default([]),
  relatedSkillId: z.string().optional(),
  completed: z.boolean().default(false),
  completedAt: z.string().optional(),
});

export const PrepPlanSchema = z.object({
  id: z.string(),
  jdId: z.string().optional(),
  targetRole: z.string(),
  durationWeeks: z.number().int().min(1).max(12).default(4),
  overview: z.string(),
  tasks: z.array(PrepTaskSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
  aiMeta: AIMetadataSchema,
});

export const PracticeAttemptSchema = z.object({
  id: z.string(),
  track: z.enum(['aptitude', 'technical', 'hr']),
  topic: z.string(),
  score: z.number().min(0).max(100),
  totalQuestions: z.number().int().min(1),
  correctCount: z.number().int().min(0),
  durationSeconds: z.number().int().min(0).default(0),
  notes: z.string().default(''),
  completedAt: z.string(),
});

// ============================================================================
// Resume Studio
// ============================================================================

export const ResumeTemplateIdSchema = z.enum([
  'clean_executive',
  'modern_technical',
  'compact_ats',
]);

export const ResumeContentSchema = z.object({
  fullName: z.string(),
  headline: z.string().default(''),
  email: z.string().default(''),
  phone: z.string().default(''),
  location: z.string().default(''),
  links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
  summary: z.string().default(''),
  education: z.array(EducationRecordSchema).default([]),
  experience: z.array(ExperienceRecordSchema).default([]),
  projects: z.array(ProjectRecordSchema).default([]),
  skillGroups: z
    .array(z.object({ category: z.string(), skills: z.array(z.string()) }))
    .default([]),
  certifications: z.array(CertificationRecordSchema).default([]),
  achievements: z.array(AchievementRecordSchema).default([]),
});

export const ResumeDocumentSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  targetRole: z.string().default(''),
  targetJdId: z.string().optional(),
  templateId: ResumeTemplateIdSchema.default('compact_ats'),
  versionNumber: z.number().int().min(1).default(1),
  content: ResumeContentSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const ATSHeuristicResultSchema = z.object({
  heuristicScore: z.number().min(0).max(100),
  disclaimer: z
    .string()
    .default(
      'Internal heuristic only — not a prediction of any employer ATS outcome.'
    ),
  missingKeywords: z.array(z.string()).default([]),
  matchedKeywords: z.array(z.string()).default([]),
  weakVerbsFound: z.array(z.string()).default([]),
  missingSections: z.array(z.string()).default([]),
  formattingWarnings: z.array(z.string()).default([]),
  suggestions: z.array(z.string()).default([]),
});

// ============================================================================
// Conversational Career Assistant
// ============================================================================

export const ChatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  groundedIn: z.array(z.string()).default([]),
  suggestedNextActions: z.array(z.string()).default([]),
  createdAt: z.string(),
  aiMeta: AIMetadataSchema.optional(),
});

// ============================================================================
// AI Mock Interview Studio (PRD Section 7.7 & Section 9: users/{uid}/interviews)
// ============================================================================

export const InterviewCategorySchema = z.enum([
  'technical',
  'coding',
  'hr',
  'behavioral',
  'project',
  'full_simulation',
]);

export const InterviewTranscriptItemSchema = z.object({
  id: z.string(),
  index: z.number().int().min(1),
  question: z.string(),
  difficulty: z.number().int().min(1).max(5),
  isFollowUp: z.boolean().default(false),
  answer: z.string(),
  feedback: z.string().default(''),
  score: z.number().min(0).max(100).default(0),
  createdAt: z.string(),
});

export const InterviewDimensionScoresSchema = z.object({
  technicalAccuracy: z.number().min(0).max(100),
  relevance: z.number().min(0).max(100),
  depth: z.number().min(0).max(100),
  communicationClarity: z.number().min(0).max(100),
  answerStructure: z.number().min(0).max(100),
});

export const InterviewSessionSchema = z.object({
  id: z.string(),
  category: InterviewCategorySchema,
  targetRole: z.string(),
  targetJdTitle: z.string().default(''),
  skills: z.array(z.string()).default([]),
  difficulty: z.number().int().min(1).max(5).default(3),
  plannedQuestions: z.number().int().min(2).max(10).default(5),
  status: z.enum(['in_progress', 'completed']).default('completed'),
  durationSeconds: z.number().int().min(0).default(0),
  transcript: z.array(InterviewTranscriptItemSchema).default([]),
  overallScore: z.number().min(0).max(100).default(0),
  dimensions: InterviewDimensionScoresSchema.optional(),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  recommendations: z.array(z.string()).default([]),
  exampleStructure: z.string().default(''),
  recommendedPractice: z.array(z.string()).default([]),
  createdAt: z.string(),
  completedAt: z.string().optional(),
  aiMeta: AIMetadataSchema,
});

export const InterviewTurnOutputSchema = z.object({
  nextQuestion: z.string(),
  isFollowUp: z.boolean().default(false),
  adjustedDifficulty: z.number().int().min(1).max(5),
  previousAnswerScore: z.number().min(0).max(100).default(0),
  previousAnswerFeedback: z.string().default(''),
  dimensionFocus: z.string().default(''),
});

export const InterviewReportOutputSchema = z.object({
  overallScore: z.number().min(0).max(100),
  dimensions: InterviewDimensionScoresSchema,
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  recommendations: z.array(z.string()).default([]),
  exampleStructure: z.string(),
  recommendedPractice: z.array(z.string()).default([]),
});

// HR Live Voice Coach evaluation output
export const HRVoiceEvalOutputSchema = z.object({
  correctnessScore: z.number().min(0).max(100),
  clarityScore: z.number().min(0).max(100),
  ownershipScore: z.number().min(0).max(100),
  structureScore: z.number().min(0).max(100),
  professionalismScore: z.number().min(0).max(100),
  verdict: z.string(),
  addressedQuestion: z.boolean().default(true),
  hrSpokenReply: z.string().default(''),
  shouldRetry: z.boolean().default(false),
  whatWentWell: z.array(z.string()).default([]),
  behaviorSuggestions: z.array(z.string()).default([]),
  deliveryTip: z.string(),
  improvedOutline: z.string(),
});

// ============================================================================
// AI Structured Response Schemas (for Gemini & Fallback validation)
// ============================================================================

export const JDExtractionOutputSchema = z.object({
  title: z.string(),
  company: z.string().default(''),
  location: z.string().default(''),
  workArrangement: WorkArrangementSchema.default('unspecified'),
  experienceRequirement: z.string().default(''),
  educationRequirement: z.string().default(''),
  recruitmentStages: z.array(z.string()).default([]),
  requirements: z.array(
    z.object({
      label: z.string(),
      category: RequirementCategorySchema,
      priority: RequirementPrioritySchema,
      notes: z.string().default(''),
    })
  ),
});

export const DescriptiveEvalOutputSchema = z.object({
  score: z.number().min(0).max(100),
  feedback: z.string(),
  strengths: z.array(z.string()).default([]),
  gaps: z.array(z.string()).default([]),
});

export const PrepPlanOutputSchema = z.object({
  overview: z.string(),
  tasks: z.array(
    z.object({
      title: z.string(),
      area: z.enum(['skill_gap', 'project_evidence', 'aptitude', 'technical', 'hr', 'resume']),
      priority: z.enum(['high', 'medium', 'low']),
      weekNumber: z.number().int().min(1).max(12),
      estimatedHours: z.number().min(0.5).max(40),
      rationale: z.string(),
      actionSteps: z.array(z.string()),
    })
  ),
});

export const BulletRewriteOutputSchema = z.object({
  rewritten: z.string(),
  changesSummary: z.string(),
  placeholdersUsed: z.boolean().default(false),
  integrityNote: z.string(),
});

export const AssistantReplyOutputSchema = z.object({
  reply: z.string(),
  groundedIn: z.array(z.string()).default([]),
  suggestedNextActions: z.array(z.string()).default([]),
});
