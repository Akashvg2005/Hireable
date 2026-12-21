import type { z } from 'zod';
import type {
  AchievementRecordSchema,
  AIMetadataSchema,
  ApprovalStatusSchema,
  AssessmentResponseItemSchema,
  AssistantReplyOutputSchema,
  ATSHeuristicResultSchema,
  BulletRewriteOutputSchema,
  CertificationRecordSchema,
  ChatMessageSchema,
  ConfidenceLevelSchema,
  DescriptiveEvalOutputSchema,
  EducationRecordSchema,
  EvidenceRecordSchema,
  EvidenceSourceTypeSchema,
  ExperienceRecordSchema,
  ExternalAccountSchema,
  ExternalProviderSchema,
  HRVoiceEvalOutputSchema,
  InterestLevelSchema,
  InterviewCategorySchema,
  InterviewDimensionScoresSchema,
  InterviewReportOutputSchema,
  InterviewSessionSchema,
  InterviewTranscriptItemSchema,
  InterviewTurnOutputSchema,
  JDExtractionOutputSchema,
  JDRequirementSchema,
  JobDescriptionSchema,
  MatchResultSchema,
  MatchStatusSchema,
  NotificationPreferencesSchema,
  PracticeAttemptSchema,
  PrepPlanOutputSchema,
  PrepPlanSchema,
  PrepTaskSchema,
  PrivacySettingsSchema,
  ProficiencyLevelSchema,
  ProfileSectionIdSchema,
  ProjectRecordSchema,
  QuestionSchema,
  RequirementMatchItemSchema,
  ResumeContentSchema,
  ResumeDocumentSchema,
  ResumeTemplateIdSchema,
  SkillCategorySchema,
  SkillClassificationSchema,
  SkillEvaluationSchema,
  SkillRelationshipSchema,
  SkillSchema,
  UserProfileSchema,
  UserSkillSchema,
} from './schemas';

export type ProficiencyLevel = z.infer<typeof ProficiencyLevelSchema>;
export type SkillClassification = z.infer<typeof SkillClassificationSchema>;
export type InterestLevel = z.infer<typeof InterestLevelSchema>;
export type EvidenceSourceType = z.infer<typeof EvidenceSourceTypeSchema>;
export type ApprovalStatus = z.infer<typeof ApprovalStatusSchema>;
export type MatchStatus = z.infer<typeof MatchStatusSchema>;
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;
export type ProfileSectionId = z.infer<typeof ProfileSectionIdSchema>;
export type AIMetadata = z.infer<typeof AIMetadataSchema>;

export type PrivacySettings = z.infer<typeof PrivacySettingsSchema>;
export type NotificationPreferences = z.infer<typeof NotificationPreferencesSchema>;
export type UserProfile = z.infer<typeof UserProfileSchema>;
export type EducationRecord = z.infer<typeof EducationRecordSchema>;
export type ExperienceRecord = z.infer<typeof ExperienceRecordSchema>;
export type ProjectRecord = z.infer<typeof ProjectRecordSchema>;
export type CertificationRecord = z.infer<typeof CertificationRecordSchema>;
export type AchievementRecord = z.infer<typeof AchievementRecordSchema>;
export type UserSkill = z.infer<typeof UserSkillSchema>;
export type EvidenceRecord = z.infer<typeof EvidenceRecordSchema>;
export type ExternalProvider = z.infer<typeof ExternalProviderSchema>;
export type ExternalAccount = z.infer<typeof ExternalAccountSchema>;

export type SkillCategory = z.infer<typeof SkillCategorySchema>;
export type Skill = z.infer<typeof SkillSchema>;
export type SkillRelationship = z.infer<typeof SkillRelationshipSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type AssessmentResponseItem = z.infer<typeof AssessmentResponseItemSchema>;
export type SkillEvaluation = z.infer<typeof SkillEvaluationSchema>;

export type JDRequirement = z.infer<typeof JDRequirementSchema>;
export type JobDescription = z.infer<typeof JobDescriptionSchema>;
export type RequirementMatchItem = z.infer<typeof RequirementMatchItemSchema>;
export type MatchResult = z.infer<typeof MatchResultSchema>;

export type PrepTask = z.infer<typeof PrepTaskSchema>;
export type PrepPlan = z.infer<typeof PrepPlanSchema>;
export type PracticeAttempt = z.infer<typeof PracticeAttemptSchema>;

export type ResumeTemplateId = z.infer<typeof ResumeTemplateIdSchema>;
export type ResumeContent = z.infer<typeof ResumeContentSchema>;
export type ResumeDocument = z.infer<typeof ResumeDocumentSchema>;
export type ATSHeuristicResult = z.infer<typeof ATSHeuristicResultSchema>;

export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type InterviewCategory = z.infer<typeof InterviewCategorySchema>;
export type InterviewTranscriptItem = z.infer<typeof InterviewTranscriptItemSchema>;
export type InterviewDimensionScores = z.infer<typeof InterviewDimensionScoresSchema>;
export type InterviewSession = z.infer<typeof InterviewSessionSchema>;
export type InterviewTurnOutput = z.infer<typeof InterviewTurnOutputSchema>;
export type InterviewReportOutput = z.infer<typeof InterviewReportOutputSchema>;
export type HRVoiceEvalOutput = z.infer<typeof HRVoiceEvalOutputSchema>;

export type JDExtractionOutput = z.infer<typeof JDExtractionOutputSchema>;
export type DescriptiveEvalOutput = z.infer<typeof DescriptiveEvalOutputSchema>;
export type PrepPlanOutput = z.infer<typeof PrepPlanOutputSchema>;
export type BulletRewriteOutput = z.infer<typeof BulletRewriteOutputSchema>;
export type AssistantReplyOutput = z.infer<typeof AssistantReplyOutputSchema>;

/** Complete owner-scoped workspace snapshot (used by local preview, exports & UI state) */
export interface CareerWorkspace {
  profile: UserProfile;
  education: EducationRecord[];
  experience: ExperienceRecord[];
  projects: ProjectRecord[];
  certifications: CertificationRecord[];
  achievements: AchievementRecord[];
  userSkills: UserSkill[];
  evidence: EvidenceRecord[];
  externalAccounts: ExternalAccount[];
  skillEvaluations: SkillEvaluation[];
  jobDescriptions: JobDescription[];
  matchResults: MatchResult[];
  prepPlans: PrepPlan[];
  practiceAttempts: PracticeAttempt[];
  resumes: ResumeDocument[];
  assistantMessages: ChatMessage[];
  interviews: InterviewSession[];
}

export const PROFICIENCY_LABELS: Record<ProficiencyLevel, { label: string; description: string; rank: number }> = {
  beginner: { label: 'Beginner', description: 'Basic awareness of concepts', rank: 1 },
  basic: { label: 'Basic', description: 'Understands fundamentals', rank: 2 },
  intermediate: { label: 'Intermediate', description: 'Works independently on common tasks', rank: 3 },
  advanced: { label: 'Advanced', description: 'Handles complex tasks confidently', rank: 4 },
  expert: { label: 'Expert', description: 'Substantial depth and experience', rank: 5 },
};

export const MATCH_STATUS_META: Record<
  MatchStatus,
  { label: string; shortLabel: string; description: string }
> = {
  evidenced_match: {
    label: 'Evidenced Match',
    shortLabel: 'Evidenced',
    description: 'Backed by assessments, projects, experience, or certifications.',
  },
  partial_match: {
    label: 'Partial Match',
    shortLabel: 'Partial',
    description: 'Declared or loosely supported — needs stronger evidence or depth.',
  },
  gap: {
    label: 'Gap',
    shortLabel: 'Gap',
    description: 'Not yet present in your profile or assessments.',
  },
  unknown: {
    label: 'Unknown',
    shortLabel: 'Unknown',
    description: 'Non-skill requirement requiring manual review or context.',
  },
};
