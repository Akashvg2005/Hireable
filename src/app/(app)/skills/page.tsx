'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  GitBranch,
  Link2,
  Plus,
  Search,
  Sparkles,
  Trash2,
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
  Select,
} from '@/components/ui/primitives';
import {
  CATEGORY_BY_ID,
  getRelatedSkills,
  SKILL_CATEGORIES,
  SKILLS_CATALOGUE,
} from '@shared/skill-catalogue';
import { PROFICIENCY_LABELS, type EvidenceSourceType, type ProficiencyLevel, type UserSkill } from '@shared/types';
import { createId } from '@/lib/utils';

export default function SkillsPage() {
  const { workspace, updateWorkspace, syncSubcollection, removeSubcollection, toast } = useApp();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [customModal, setCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('software-engineering');
  const [evidenceModalSkill, setEvidenceModalSkill] = useState<UserSkill | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evUrl, setEvUrl] = useState('');
  const [evType, setEvType] = useState<EvidenceSourceType>('project');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

  const ownedMap = useMemo(
    () => new Map((workspace?.userSkills ?? []).map((s) => [s.skillId, s])),
    [workspace?.userSkills]
  );

  const filteredCatalogue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SKILLS_CATALOGUE.filter((s) => {
      if (categoryFilter !== 'all' && s.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.aliases.some((a) => a.toLowerCase().includes(q)) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [query, categoryFilter]);

  if (!workspace) return null;

  const addSkill = (skillId: string, name: string, categoryId: string, isCustom = false) => {
    if (ownedMap.has(skillId)) return;
    const item: UserSkill = {
      skillId,
      skillName: name,
      categoryId,
      categoryName: CATEGORY_BY_ID.get(categoryId)?.name || 'Custom',
      isCustom,
      proficiency: 'basic',
      yearsExperience: 0.5,
      lastUsedDate: new Date().toISOString().slice(0, 7),
      classification: 'secondary',
      interest: 'medium',
      evidenceIds: [],
      assessmentCount: 0,
      updatedAt: new Date().toISOString(),
    };
    updateWorkspace((p) => ({ ...p, userSkills: [item, ...p.userSkills] }));
    syncSubcollection('userSkills', item);
    toast(`Added ${name} to your skill profile.`, 'success');
  };

  const updateUserSkill = (skillId: string, patch: Partial<UserSkill>) => {
    updateWorkspace((p) => ({
      ...p,
      userSkills: p.userSkills.map((s) => {
        if (s.skillId !== skillId) return s;
        const next = { ...s, ...patch, updatedAt: new Date().toISOString() };
        syncSubcollection('userSkills', next);
        return next;
      }),
    }));
  };

  const removeSkill = (skillId: string) => {
    updateWorkspace((p) => ({
      ...p,
      userSkills: p.userSkills.filter((s) => s.skillId !== skillId),
    }));
    removeSubcollection('userSkills', skillId);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    if (!name) return;
    const id = `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    addSkill(id, name, customCategory, true);
    setCustomName('');
    setCustomModal(false);
  };

  const handleAttachEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evidenceModalSkill || !evTitle.trim()) return;
    const ev = {
      id: createId('ev'),
      title: evTitle.trim(),
      sourceType: evType,
      sourceUrl: evUrl.trim(),
      summary: `Supporting evidence attached for ${evidenceModalSkill.skillName}.`,
      approvalStatus: 'approved' as const,
      linkedSkillIds: [evidenceModalSkill.skillId],
      createdAt: new Date().toISOString(),
    };
    updateWorkspace((p) => ({
      ...p,
      evidence: [ev, ...p.evidence],
      userSkills: p.userSkills.map((s) =>
        s.skillId === evidenceModalSkill.skillId
          ? { ...s, evidenceIds: [...s.evidenceIds, ev.id], updatedAt: ev.createdAt }
          : s
      ),
    }));
    syncSubcollection('evidence', ev);
    toast('Evidence attached and traceable.', 'success');
    setEvTitle('');
    setEvUrl('');
    setEvidenceModalSkill(null);
  };

  const related = selectedSkillId ? getRelatedSkills(selectedSkillId) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Skill Catalogue & Intelligence"
        title="Skills, proficiency & evidence"
        description="Declare skills across 17 domains, attach traceable evidence, inspect prerequisites, and launch adaptive assessments."
        actions={
          <Button size="sm" onClick={() => setCustomModal(true)}>
            <Plus className="h-4 w-4" /> Custom Skill
          </Button>
        }
      />

      {/* Active User Skills */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Your Declared Skills ({workspace.userSkills.length})
          </h2>
          <Link href="/assessments" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" /> Validate with Adaptive Assessment
          </Link>
        </div>

        {workspace.userSkills.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No skills declared yet"
            description="Pick skills from the searchable catalogue below or add a custom domain skill."
          />
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {workspace.userSkills.map((s) => {
              const linkedEv = workspace.evidence.filter((e) =>
                e.linkedSkillIds.includes(s.skillId)
              );
              const isSelected = selectedSkillId === s.skillId;
              return (
                <Card
                  key={s.skillId}
                  className={`p-4 space-y-3 transition ${isSelected ? 'ring-2 ring-blue-500/40 border-blue-400' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedSkillId(isSelected ? null : s.skillId)}
                        className="text-sm font-bold text-slate-900 hover:text-blue-600 transition cursor-pointer text-left"
                      >
                        {s.skillName}
                      </button>
                      <p className="text-[11px] text-slate-500">{s.categoryName}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {s.latestAssessmentScore !== undefined && (
                        <Badge tone={s.latestAssessmentScore >= 65 ? 'emerald' : 'amber'}>
                          Assessed {s.latestAssessmentScore}%
                        </Badge>
                      )}
                      <button
                        aria-label={`Remove ${s.skillName}`}
                        onClick={() => removeSkill(s.skillId)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400 block mb-1">Level</span>
                      <select
                        value={s.proficiency}
                        onChange={(e) =>
                          updateUserSkill(s.skillId, { proficiency: e.target.value as ProficiencyLevel })
                        }
                        className="w-full h-8 px-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        {Object.entries(PROFICIENCY_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400 block mb-1">Years</span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="40"
                        value={s.yearsExperience}
                        onChange={(e) =>
                          updateUserSkill(s.skillId, { yearsExperience: Number(e.target.value) || 0 })
                        }
                        className="w-full h-8 px-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400 block mb-1">Priority</span>
                      <select
                        value={s.classification}
                        onChange={(e) =>
                          updateUserSkill(s.skillId, {
                            classification: e.target.value as 'primary' | 'secondary',
                          })
                        }
                        className="w-full h-8 px-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="primary">Primary</option>
                        <option value="secondary">Secondary</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Link2 className="h-3 w-3" />
                      {linkedEv.length} evidence item(s)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedSkillId(isSelected ? null : s.skillId)}
                        className="font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                      >
                        <GitBranch className="h-3 w-3" /> Graph
                      </button>
                      <button
                        onClick={() => setEvidenceModalSkill(s)}
                        className="font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        + Evidence
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Prerequisite / Related Graph Drawer */}
      {selectedSkillId && (
        <Card className="p-5 bg-slate-900 text-white border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-emerald-400" />
              Skill Relationships for {ownedMap.get(selectedSkillId)?.skillName || selectedSkillId}
            </h3>
            <button
              onClick={() => setSelectedSkillId(null)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          {related.length === 0 ? (
            <p className="text-xs text-slate-400">No prerequisite links mapped for this skill yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {related.map(({ skill, relationship, direction }) => (
                <div key={relationship.id} className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs">
                  <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
                    {direction === 'incoming' ? `Prerequisite: ${relationship.type}` : `Leads into: ${relationship.type}`}
                  </p>
                  <p className="font-bold text-white mt-0.5">{skill.name}</p>
                  <p className="text-slate-300 mt-1 text-[11px]">{relationship.note}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Searchable 17-Category Catalogue */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <Input
              className="pl-9"
              placeholder="Search skills (e.g. Python, RAG, Firestore, Docker, SQL)…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            className="sm:w-64"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All 17 Categories</option>
            {SKILL_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap gap-2 max-h-80 overflow-y-auto p-0.5">
          {filteredCatalogue.map((skill) => {
            const added = ownedMap.has(skill.id);
            return (
              <button
                key={skill.id}
                disabled={added}
                onClick={() => addSkill(skill.id, skill.name, skill.categoryId)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition cursor-pointer ${
                  added
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-900 hover:bg-slate-50'
                }`}
              >
                {added ? '✓' : <Plus className="h-3 w-3 text-slate-400" />}
                {skill.name}
              </button>
            );
          })}
        </div>
      </Card>

      {/* External Evidence Connectors (PRD Section 7.4) */}
      <Card className="p-5 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-slate-900">Link Google, GitHub, LinkedIn & Portfolio</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {(workspace.externalAccounts?.length || 0)} connected account(s). Import public GitHub repos, upload official LinkedIn exports, or scan your portfolio URL.
          </p>
        </div>
        <Link href="/settings">
          <Button size="sm" variant="secondary">Manage Linked Accounts</Button>
        </Link>
      </Card>

      {/* Custom Skill Modal */}
      <Modal open={customModal} onClose={() => setCustomModal(false)} title="Add Custom Skill">
        <form onSubmit={handleAddCustom} className="space-y-4">
          <Field label="Skill Name">
            <Input required value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="e.g. LangGraph, AutoCAD, Tally" />
          </Field>
          <Field label="Category">
            <Select value={customCategory} onChange={(e) => setCustomCategory(e.target.value)}>
              {SKILL_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCustomModal(false)}>Cancel</Button>
            <Button type="submit">Add Skill</Button>
          </div>
        </form>
      </Modal>

      {/* Attach Evidence Modal */}
      <Modal
        open={evidenceModalSkill !== null}
        onClose={() => setEvidenceModalSkill(null)}
        title={`Attach evidence for ${evidenceModalSkill?.skillName || ''}`}
        description="Traceable evidence upgrades skills from self-claims to credible proof."
      >
        <form onSubmit={handleAttachEvidence} className="space-y-4">
          <Field label="Evidence Title">
            <Input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="e.g. Deployed Next.js E-commerce Repo" />
          </Field>
          <Field label="Source Type">
            <Select value={evType} onChange={(e) => setEvType(e.target.value as EvidenceSourceType)}>
              <option value="project">Project</option>
              <option value="experience">Work Experience</option>
              <option value="certification">Certification</option>
              <option value="github">GitHub Repository</option>
              <option value="portfolio">Portfolio URL</option>
              <option value="linkedin_export">LinkedIn Export</option>
              <option value="manual">Manual Artifact</option>
            </Select>
          </Field>
          <Field label="URL (optional)">
            <Input value={evUrl} onChange={(e) => setEvUrl(e.target.value)} placeholder="https://..." />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEvidenceModalSkill(null)}>Cancel</Button>
            <Button type="submit">Save Evidence</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
