'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Briefcase,
  Download,
  Eye,
  EyeOff,
  FolderGit2,
  GraduationCap,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { computeProfileCompleteness } from '@shared/scoring';
import type {
  AchievementRecord,
  CertificationRecord,
  EducationRecord,
  ExperienceRecord,
  ProfileSectionId,
  ProjectRecord,
} from '@shared/types';
import { createId, downloadJson, sanitizeExternalUrl } from '@/lib/utils';

type TabId = 'basics' | 'education' | 'experience' | 'projects' | 'credentials' | 'layout';

const SECTION_LABELS: Record<ProfileSectionId, string> = {
  summary: 'Summary',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  certifications: 'Certifications',
  achievements: 'Achievements',
};

export default function ProfilePage() {
  const { workspace, updateWorkspace, updateProfile, syncSubcollection, removeSubcollection, toast } = useApp();
  const [tab, setTab] = useState<TabId>('basics');
  const [modalKind, setModalKind] = useState<null | 'education' | 'experience' | 'project' | 'certification' | 'achievement'>(null);

  // Form states for modal CRUD
  const [form, setForm] = useState<Record<string, string>>({});

  if (!workspace) return null;
  const completeness = computeProfileCompleteness(workspace);

  const openModal = (kind: typeof modalKind) => {
    setForm({});
    setModalKind(kind);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (modalKind === 'education') {
      const rec: EducationRecord = {
        id: createId('edu'),
        institution: form.institution || 'Institution',
        degree: form.degree || 'Degree',
        fieldOfStudy: form.fieldOfStudy || '',
        startDate: form.startDate || '',
        endDate: form.endDate || '',
        isCurrent: form.isCurrent === 'yes',
        grade: form.grade || '',
        highlights: (form.highlights || '').split('\n').map((s) => s.trim()).filter(Boolean),
      };
      updateWorkspace((p) => ({ ...p, education: [rec, ...p.education] }));
      syncSubcollection('education', rec);
      toast('Education record added.', 'success');
    } else if (modalKind === 'experience') {
      const rec: ExperienceRecord = {
        id: createId('exp'),
        company: form.company || 'Organization',
        role: form.role || 'Role',
        employmentType: (form.employmentType as ExperienceRecord['employmentType']) || 'internship',
        location: form.location || '',
        startDate: form.startDate || '',
        endDate: form.endDate || '',
        isCurrent: form.isCurrent === 'yes',
        bullets: (form.bullets || '').split('\n').map((s) => s.trim()).filter(Boolean),
        linkedSkillIds: [],
      };
      updateWorkspace((p) => ({ ...p, experience: [rec, ...p.experience] }));
      syncSubcollection('experience', rec);
      toast('Experience record added.', 'success');
    } else if (modalKind === 'project') {
      const rec: ProjectRecord = {
        id: createId('proj'),
        title: form.title || 'Untitled Project',
        role: form.role || '',
        description: form.description || '',
        url: form.url || '',
        startDate: form.startDate || '',
        endDate: form.endDate || '',
        highlights: (form.highlights || '').split('\n').map((s) => s.trim()).filter(Boolean),
        linkedSkillIds: [],
      };
      updateWorkspace((p) => ({ ...p, projects: [rec, ...p.projects] }));
      syncSubcollection('projects', rec);
      toast('Project added.', 'success');
    } else if (modalKind === 'certification') {
      const rec: CertificationRecord = {
        id: createId('cert'),
        name: form.name || 'Certification',
        issuer: form.issuer || '',
        issueDate: form.issueDate || '',
        credentialId: form.credentialId || '',
        credentialUrl: form.credentialUrl || '',
        linkedSkillIds: [],
      };
      updateWorkspace((p) => ({ ...p, certifications: [rec, ...p.certifications] }));
      syncSubcollection('certifications', rec);
      toast('Certification added.', 'success');
    } else if (modalKind === 'achievement') {
      const rec: AchievementRecord = {
        id: createId('ach'),
        title: form.title || 'Achievement',
        category: (form.category as AchievementRecord['category']) || 'academic',
        date: form.date || '',
        description: form.description || '',
      };
      updateWorkspace((p) => ({ ...p, achievements: [rec, ...p.achievements] }));
      syncSubcollection('achievements', rec);
      toast('Achievement added.', 'success');
    }
    setModalKind(null);
  };

  const moveSection = (index: number, delta: number) => {
    const order = [...workspace.profile.sectionOrder];
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    [order[index], order[target]] = [order[target], order[index]];
    updateProfile({ sectionOrder: order });
  };

  const toggleHideSection = (id: ProfileSectionId) => {
    const hidden = workspace.profile.hiddenSections.includes(id)
      ? workspace.profile.hiddenSections.filter((x) => x !== id)
      : [...workspace.profile.hiddenSections, id];
    updateProfile({ hiddenSections: hidden });
  };

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'basics', label: 'Personal & Goals' },
    { id: 'education', label: `Education (${workspace.education.length})` },
    { id: 'experience', label: `Experience (${workspace.experience.length})` },
    { id: 'projects', label: `Projects (${workspace.projects.length})` },
    { id: 'credentials', label: `Certs & Awards (${workspace.certifications.length + workspace.achievements.length})` },
    { id: 'layout', label: 'Section Order' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Professional Identity"
        title="Your persistent profile"
        description="Every record here feeds your skill evidence, job-description matching, and role-specific resumes."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              downloadJson(workspace, `hireable-profile-${workspace.profile.uid}.json`);
              toast('Exported your profile data as JSON.', 'success');
            }}
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </Button>
        }
      />

      {/* Completeness strip */}
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-800">Profile Completeness</span>
            <span className="font-bold text-slate-900">{completeness.percent}%</span>
          </div>
          <ProgressBar value={completeness.percent} tone={completeness.percent >= 80 ? 'emerald' : 'blue'} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {completeness.checks
            .filter((c) => !c.done)
            .slice(0, 2)
            .map((c) => (
              <Badge key={c.id} tone="amber">Next: {c.label}</Badge>
            ))}
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              tab === t.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'basics' && (
        <Card className="p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name">
              <Input
                value={workspace.profile.fullName}
                onChange={(e) => updateProfile({ fullName: e.target.value })}
              />
            </Field>
            <Field label="Headline">
              <Input
                value={workspace.profile.headline}
                onChange={(e) => updateProfile({ headline: e.target.value })}
                placeholder="e.g. Final-Year CS Student · Full-Stack"
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={workspace.profile.email}
                onChange={(e) => updateProfile({ email: e.target.value })}
              />
            </Field>
            <Field label="Phone">
              <Input
                value={workspace.profile.phone}
                onChange={(e) => updateProfile({ phone: e.target.value })}
                placeholder="+91 98765 43210"
              />
            </Field>
            <Field label="Location">
              <Input
                value={workspace.profile.location}
                onChange={(e) => updateProfile({ location: e.target.value })}
              />
            </Field>
            <Field label="Career Stage">
              <Select
                value={workspace.profile.careerStage}
                onChange={(e) =>
                  updateProfile({ careerStage: e.target.value as typeof workspace.profile.careerStage })
                }
              >
                <option value="student">College Student</option>
                <option value="fresh_graduate">Fresh Graduate</option>
                <option value="early_career">Early-Career Professional</option>
              </Select>
            </Field>
          </div>

          <Field label="Professional Summary">
            <Textarea
              rows={3}
              value={workspace.profile.summary}
              onChange={(e) => updateProfile({ summary: e.target.value })}
            />
          </Field>

          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="LinkedIn URL">
              <Input
                value={workspace.profile.linkedinUrl}
                onChange={(e) => updateProfile({ linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/..."
              />
            </Field>
            <Field label="GitHub URL">
              <Input
                value={workspace.profile.githubUrl}
                onChange={(e) => updateProfile({ githubUrl: e.target.value })}
                placeholder="https://github.com/..."
              />
            </Field>
            <Field label="Portfolio URL">
              <Input
                value={workspace.profile.portfolioUrl}
                onChange={(e) => updateProfile({ portfolioUrl: e.target.value })}
                placeholder="https://..."
              />
            </Field>
          </div>

          <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-3 gap-4">
            <Field label="Target Roles (comma-separated)">
              <Input
                value={workspace.profile.targetRoles.join(', ')}
                onChange={(e) =>
                  updateProfile({
                    targetRoles: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </Field>
            <Field label="Preferred Locations">
              <Input
                value={workspace.profile.preferredLocations.join(', ')}
                onChange={(e) =>
                  updateProfile({
                    preferredLocations: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </Field>
            <Field label="Target Industries">
              <Input
                value={workspace.profile.targetIndustries.join(', ')}
                onChange={(e) =>
                  updateProfile({
                    targetIndustries: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </Field>
          </div>
          <p className="text-[11px] text-slate-400">Changes save automatically.</p>
        </Card>
      )}

      {tab === 'education' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => openModal('education')}>
              <Plus className="h-4 w-4" /> Add Education
            </Button>
          </div>
          {workspace.education.length === 0 ? (
            <EmptyState
              icon={<GraduationCap className="h-5 w-5" />}
              title="No education records yet"
              description="Add your college, degree, and relevant coursework."
              action={<Button size="sm" onClick={() => openModal('education')}>Add Education</Button>}
            />
          ) : (
            workspace.education.map((edu) => (
              <Card key={edu.id} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {edu.degree}{edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {edu.institution} {edu.grade ? `· ${edu.grade}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {edu.startDate || '—'} – {edu.isCurrent ? 'Present' : edu.endDate || '—'}
                  </p>
                  {edu.highlights.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc list-inside">
                      {edu.highlights.map((h, i) => <li key={i}>{h}</li>)}
                    </ul>
                  )}
                </div>
                <button
                  aria-label="Delete education record"
                  onClick={() => {
                    updateWorkspace((p) => ({ ...p, education: p.education.filter((x) => x.id !== edu.id) }));
                    removeSubcollection('education', edu.id);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'experience' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => openModal('experience')}>
              <Plus className="h-4 w-4" /> Add Experience
            </Button>
          </div>
          {workspace.experience.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="h-5 w-5" />}
              title="No experience records yet"
              description="Add internships, part-time roles, freelance work, or volunteering."
              action={<Button size="sm" onClick={() => openModal('experience')}>Add Experience</Button>}
            />
          ) : (
            workspace.experience.map((exp) => (
              <Card key={exp.id} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900">{exp.role}</h3>
                    <Badge tone="neutral">{exp.employmentType.replace('_', ' ')}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {exp.company}{exp.location ? ` · ${exp.location}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {exp.startDate || '—'} – {exp.isCurrent ? 'Present' : exp.endDate || '—'}
                  </p>
                  {exp.bullets.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-slate-700 list-disc list-inside">
                      {exp.bullets.map((b, i) => <li key={i}>{b}</li>)}
                    </ul>
                  )}
                </div>
                <button
                  aria-label="Delete experience"
                  onClick={() => {
                    updateWorkspace((p) => ({ ...p, experience: p.experience.filter((x) => x.id !== exp.id) }));
                    removeSubcollection('experience', exp.id);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'projects' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => openModal('project')}>
              <Plus className="h-4 w-4" /> Add Project
            </Button>
          </div>
          {workspace.projects.length === 0 ? (
            <EmptyState
              icon={<FolderGit2 className="h-5 w-5" />}
              title="No projects added yet"
              description="Projects provide concrete evidence for skills when matching job descriptions."
              action={<Button size="sm" onClick={() => openModal('project')}>Add Project</Button>}
            />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {workspace.projects.map((proj) => (
                <Card key={proj.id} className="p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{proj.title}</h3>
                      <button
                        aria-label="Delete project"
                        onClick={() => {
                          updateWorkspace((p) => ({ ...p, projects: p.projects.filter((x) => x.id !== proj.id) }));
                          removeSubcollection('projects', proj.id);
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {proj.role && <p className="text-[11px] font-medium text-blue-600 mt-0.5">{proj.role}</p>}
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{proj.description}</p>
                    {proj.highlights.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc list-inside">
                        {proj.highlights.map((h, i) => <li key={i}>{h}</li>)}
                      </ul>
                    )}
                  </div>
                  {proj.url && sanitizeExternalUrl(proj.url) && (
                    <a
                      href={sanitizeExternalUrl(proj.url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-blue-600 hover:underline truncate"
                    >
                      {proj.url}
                    </a>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'credentials' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Award className="h-4 w-4 text-blue-600" /> Certifications
              </h3>
              <Button size="sm" variant="secondary" onClick={() => openModal('certification')}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            {workspace.certifications.map((c) => (
              <Card key={c.id} className="p-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.issuer}{c.issueDate ? ` · ${c.issueDate}` : ''}</p>
                </div>
                <button
                  aria-label="Delete certification"
                  onClick={() => {
                    updateWorkspace((p) => ({ ...p, certifications: p.certifications.filter((x) => x.id !== c.id) }));
                    removeSubcollection('certifications', c.id);
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </Card>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" /> Achievements & Extracurriculars
              </h3>
              <Button size="sm" variant="secondary" onClick={() => openModal('achievement')}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            {workspace.achievements.map((a) => (
              <Card key={a.id} className="p-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{a.description}</p>
                </div>
                <button
                  aria-label="Delete achievement"
                  onClick={() => {
                    updateWorkspace((p) => ({ ...p, achievements: p.achievements.filter((x) => x.id !== a.id) }));
                    removeSubcollection('achievements', a.id);
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'layout' && (
        <Card className="p-6 space-y-3 max-w-xl">
          <p className="text-xs text-slate-500 mb-2">
            Reorder or hide sections to control how your professional profile is presented.
          </p>
          {workspace.profile.sectionOrder.map((sec, idx) => {
            const hidden = workspace.profile.hiddenSections.includes(sec);
            return (
              <div
                key={sec}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/70"
              >
                <span className={`text-sm font-medium ${hidden ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                  {SECTION_LABELS[sec]}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    aria-label="Move up"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    aria-label="Move down"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === workspace.profile.sectionOrder.length - 1}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    aria-label={hidden ? 'Show section' : 'Hide section'}
                    onClick={() => toggleHideSection(sec)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-white cursor-pointer"
                  >
                    {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Shared Add Record Modal */}
      <Modal
        open={modalKind !== null}
        onClose={() => setModalKind(null)}
        title={`Add ${modalKind ? modalKind.charAt(0).toUpperCase() + modalKind.slice(1) : ''}`}
      >
        <form onSubmit={handleSaveModal} className="space-y-3.5">
          {modalKind === 'education' && (
            <>
              <Field label="Institution"><Input required value={form.institution || ''} onChange={(e) => setForm({ ...form, institution: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Degree"><Input required value={form.degree || ''} onChange={(e) => setForm({ ...form, degree: e.target.value })} placeholder="B.Tech" /></Field>
                <Field label="Field of Study"><Input value={form.fieldOfStudy || ''} onChange={(e) => setForm({ ...form, fieldOfStudy: e.target.value })} /></Field>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Start"><Input value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} placeholder="2023-08" /></Field>
                <Field label="End"><Input value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} placeholder="2027-05" /></Field>
                <Field label="Grade / CGPA"><Input value={form.grade || ''} onChange={(e) => setForm({ ...form, grade: e.target.value })} /></Field>
              </div>
              <Field label="Highlights (one per line)"><Textarea rows={3} value={form.highlights || ''} onChange={(e) => setForm({ ...form, highlights: e.target.value })} /></Field>
            </>
          )}
          {modalKind === 'experience' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Company / Org"><Input required value={form.company || ''} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
                <Field label="Role"><Input required value={form.role || ''} onChange={(e) => setForm({ ...form, role: e.target.value })} /></Field>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Type">
                  <Select value={form.employmentType || 'internship'} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}>
                    <option value="internship">Internship</option>
                    <option value="full_time">Full-time</option>
                    <option value="part_time">Part-time</option>
                    <option value="freelance">Freelance</option>
                    <option value="volunteer">Volunteer</option>
                  </Select>
                </Field>
                <Field label="Start"><Input value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} placeholder="2026-05" /></Field>
                <Field label="End"><Input value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} placeholder="2026-07" /></Field>
              </div>
              <Field label="Truthful bullets (one per line)"><Textarea rows={4} value={form.bullets || ''} onChange={(e) => setForm({ ...form, bullets: e.target.value })} /></Field>
            </>
          )}
          {modalKind === 'project' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Project Title"><Input required value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
                <Field label="Your Role"><Input value={form.role || ''} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Backend Developer" /></Field>
              </div>
              <Field label="Summary"><Textarea rows={3} required value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
              <Field label="Repository / Live URL"><Input value={form.url || ''} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://github.com/..." /></Field>
              <Field label="Key highlights (one per line)"><Textarea rows={2} value={form.highlights || ''} onChange={(e) => setForm({ ...form, highlights: e.target.value })} /></Field>
            </>
          )}
          {modalKind === 'certification' && (
            <>
              <Field label="Certification Name"><Input required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Issuer"><Input value={form.issuer || ''} onChange={(e) => setForm({ ...form, issuer: e.target.value })} /></Field>
                <Field label="Issue Date"><Input value={form.issueDate || ''} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} placeholder="2026-02" /></Field>
              </div>
            </>
          )}
          {modalKind === 'achievement' && (
            <>
              <Field label="Title"><Input required value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
              <Field label="Category">
                <Select value={form.category || 'academic'} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="academic">Academic</option>
                  <option value="hackathon">Hackathon</option>
                  <option value="award">Award</option>
                  <option value="extracurricular">Extracurricular</option>
                  <option value="leadership">Leadership</option>
                </Select>
              </Field>
              <Field label="Description"><Textarea rows={2} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            </>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalKind(null)}>Cancel</Button>
            <Button type="submit">Save Record</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
