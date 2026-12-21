import type { ResumeTemplateId } from './types';

export interface ResumeTemplateMeta {
  id: ResumeTemplateId;
  name: string;
  tagline: string;
  bestFor: string;
  atsFriendly: string;
}

export const RESUME_TEMPLATES: ResumeTemplateMeta[] = [
  {
    id: 'compact_ats',
    name: 'Compact ATS',
    tagline: 'Single-column, crisp hierarchy, zero visual clutter.',
    bestFor: 'Online portals, campus placements & automated screening',
    atsFriendly: 'Highest compatibility',
  },
  {
    id: 'modern_technical',
    name: 'Modern Technical',
    tagline: 'Clean accent rules highlighting projects, stack & impact.',
    bestFor: 'Software, Data, AI/ML & Engineering roles',
    atsFriendly: 'High compatibility',
  },
  {
    id: 'clean_executive',
    name: 'Clean Classic',
    tagline: 'Traditional serif headings with balanced spacing.',
    bestFor: 'Product, Consulting, Management & Analyst roles',
    atsFriendly: 'High compatibility',
  },
];
