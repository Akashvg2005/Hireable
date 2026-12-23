'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  CheckCircle2,
  FileUp,
  Plus,
  Sparkles,
  Target,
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
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { matchJDToWorkspace } from '@shared/matching';
import { MATCH_STATUS_META, type JDRequirement, type JobDescription, type MatchResult } from '@shared/types';
import { createId } from '@/lib/utils';
import { authedFetch } from '@/lib/security/api-client';
import { MatchStackedBar } from '@/components/charts/career-charts';

export default function JobsPage() {
  const router = useRouter();
  const { workspace, updateWorkspace, syncTopLevel, syncSubcollection, toast } = useApp();

  const [rawText, setRawText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [draftJd, setDraftJd] = useState<JobDescription | null>(null);
  const [newReqLabel, setNewReqLabel] = useState('');
  const [newReqPriority, setNewReqPriority] = useState<'mandatory' | 'preferred'>('mandatory');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(
    workspace?.matchResults[0]?.id || null
  );
  const [generatingPlan, setGeneratingPlan] = useState(false);

  if (!workspace) return null;

  const activeMatch: MatchResult | undefined =
    workspace.matchResults.find((m) => m.id === selectedMatchId) || workspace.matchResults[0];

  const handleParseText = async () => {
    if (rawText.trim().length < 25) {
      toast('Paste at least a short job description first.', 'error');
      return;
    }
    setParsing(true);
    try {
      const res = await authedFetch('/api/ai/parse-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to extract JD');
      const now = new Date().toISOString();
      setDraftJd({
        id: createId('jd'),
        ownerUid: workspace.profile.uid,
        title: json.extracted.title || 'Target Role',
        company: json.extracted.company || '',
        location: json.extracted.location || '',
        workArrangement: json.extracted.workArrangement || 'unspecified',
        experienceRequirement: json.extracted.experienceRequirement || '',
        educationRequirement: json.extracted.educationRequirement || '',
        rawText: json.rawText,
        recruitmentStages: json.extracted.recruitmentStages || [],
        requirements: json.extracted.requirements || [],
        reviewedByUser: false,
        createdAt: now,
        updatedAt: now,
        aiMeta: json.aiMeta,
      });
      toast('Extracted requirements — please review & edit before matching.', 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'JD extraction failed', 'error');
    } finally {
      setParsing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authedFetch('/api/ai/parse-jd', { method: 'POST', body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'File parsing failed');
      const now = new Date().toISOString();
      setRawText(json.rawText);
      setDraftJd({
        id: createId('jd'),
        ownerUid: workspace.profile.uid,
        title: json.extracted.title || file.name.replace(/\.[^.]+$/, ''),
        company: json.extracted.company || '',
        location: json.extracted.location || '',
        workArrangement: json.extracted.workArrangement || 'unspecified',
        experienceRequirement: json.extracted.experienceRequirement || '',
        educationRequirement: json.extracted.educationRequirement || '',
        rawText: json.rawText,
        sourceFileName: file.name,
        recruitmentStages: json.extracted.recruitmentStages || [],
        requirements: json.extracted.requirements || [],
        reviewedByUser: false,
        createdAt: now,
        updatedAt: now,
        aiMeta: json.aiMeta,
      });
      toast(`Parsed ${file.name}. Review requirements below.`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setParsing(false);
      e.target.value = '';
    }
  };

  const handleRunMatch = () => {
    if (!draftJd) return;
    const finalized: JobDescription = {
      ...draftJd,
      reviewedByUser: true,
      updatedAt: new Date().toISOString(),
    };
    const match = matchJDToWorkspace(workspace, finalized);
    updateWorkspace((p) => ({
      ...p,
      jobDescriptions: [finalized, ...p.jobDescriptions.filter((j) => j.id !== finalized.id)],
      matchResults: [match, ...p.matchResults],
    }));
    syncTopLevel('jobDescriptions', finalized);
    syncTopLevel('matchResults', match);
    setSelectedMatchId(match.id);
    setDraftJd(null);
    setRawText('');
    toast('Evidence-based match complete!', 'success');
  };

  const handleGeneratePrepPlan = async (match: MatchResult) => {
    setGeneratingPlan(true);
    try {
      const priorityGaps = match.items
        .filter((i) => i.status === 'gap')
        .map((i) => i.label);
      const partialMatches = match.items
        .filter((i) => i.status === 'partial_match')
        .map((i) => i.label);
      const evidencedStrengths = match.items
        .filter((i) => i.status === 'evidenced_match')
        .map((i) => i.label);

      const res = await authedFetch('/api/ai/generate-prep-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRole: match.jdTitle,
          durationWeeks: 4,
          priorityGaps,
          partialMatches,
          evidencedStrengths,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Plan generation failed');
      const now = new Date().toISOString();
      const plan = {
        id: createId('plan'),
        jdId: match.jdId,
        targetRole: match.jdTitle,
        durationWeeks: 4,
        overview: json.data.overview,
        tasks: json.data.tasks.map((t: Record<string, unknown>, idx: number) => ({
          id: createId(`task${idx}`),
          ...t,
          completed: false,
        })),
        createdAt: now,
        updatedAt: now,
        aiMeta: json.aiMeta,
      };
      updateWorkspace((p) => ({ ...p, prepPlans: [plan, ...p.prepPlans] }));
      syncSubcollection('prepPlans', plan);
      toast('Personalized 4-week prep plan created!', 'success');
      router.push('/prep');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to generate plan', 'error');
    } finally {
      setGeneratingPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Journey 3 · Job Description Intelligence"
        title="Analyse JDs & surface evidence gaps"
        description="Upload a PDF/DOCX/TXT or paste a job description. Review extracted requirements before comparing against your profile."
      />

      {/* Input / Upload Card */}
      {!draftJd && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">New Job Description</h2>
              <p className="text-xs text-slate-500">Hireable extracts only what is explicitly stated — never inventing hiring stages.</p>
            </div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
              <FileUp className="h-4 w-4 text-blue-600" />
              Upload PDF / DOCX / TXT
              <input
                type="file"
                accept=".pdf,.docx,.txt,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
          </div>
          <Textarea
            rows={5}
            placeholder="Paste a job description here (role, company, required skills, nice-to-haves, responsibilities)…"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-slate-400">Supports PDF, DOCX & TXT up to 10 MB.</p>
            <Button onClick={handleParseText} loading={parsing}>
              <Sparkles className="h-4 w-4" /> Extract Requirements
            </Button>
          </div>
        </Card>
      )}

      {/* User Review & Correction Step (PRD Section 7.5) */}
      {draftJd && (
        <Card className="p-6 space-y-5 border-blue-200 ring-2 ring-blue-500/15">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Badge tone="blue" className="mb-1.5">Step 2 · Review & Edit Extraction</Badge>
              <h2 className="text-base font-bold text-slate-900">Confirm requirements before analysis</h2>
              {draftJd.aiMeta.note && (
                <p className="text-[11px] text-amber-700 mt-1">{draftJd.aiMeta.note}</p>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={() => setDraftJd(null)}>Cancel</Button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Job Title">
              <Input
                value={draftJd.title}
                onChange={(e) => setDraftJd({ ...draftJd, title: e.target.value })}
              />
            </Field>
            <Field label="Company (if stated)">
              <Input
                value={draftJd.company}
                onChange={(e) => setDraftJd({ ...draftJd, company: e.target.value })}
              />
            </Field>
            <Field label="Location / Arrangement">
              <Input
                value={draftJd.location}
                onChange={(e) => setDraftJd({ ...draftJd, location: e.target.value })}
              />
            </Field>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Extracted Requirements ({draftJd.requirements.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {draftJd.requirements.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border bg-slate-50 border-slate-200"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${r.priority === 'mandatory' ? 'bg-slate-900' : 'bg-blue-400'}`} />
                  {r.label}
                  <button
                    aria-label={`Remove ${r.label}`}
                    onClick={() =>
                      setDraftJd({
                        ...draftJd,
                        requirements: draftJd.requirements.filter((x) => x.id !== r.id),
                      })
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Input
                className="flex-1 min-w-[200px]"
                placeholder="Add missed requirement (e.g. Kubernetes)"
                value={newReqLabel}
                onChange={(e) => setNewReqLabel(e.target.value)}
              />
              <Select
                className="w-36"
                value={newReqPriority}
                onChange={(e) => setNewReqPriority(e.target.value as 'mandatory' | 'preferred')}
              >
                <option value="mandatory">Mandatory</option>
                <option value="preferred">Preferred</option>
              </Select>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (!newReqLabel.trim()) return;
                  const item: JDRequirement = {
                    id: createId('req'),
                    label: newReqLabel.trim(),
                    category: 'skill',
                    priority: newReqPriority,
                    notes: '',
                  };
                  setDraftJd({ ...draftJd, requirements: [...draftJd.requirements, item] });
                  setNewReqLabel('');
                }}
              >
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="accent" onClick={handleRunMatch}>
              <CheckCircle2 className="h-4 w-4" /> Run Evidence-Based Match
            </Button>
          </div>
        </Card>
      )}

      {/* Match Results History & Breakdown */}
      {workspace.matchResults.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No job matches analysed yet"
          description="Paste a target job description above to compare its requirements against your skills, projects, experience, and assessments."
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Analysed Roles ({workspace.matchResults.length})
            </p>
            {workspace.matchResults.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedMatchId(m.id)}
                className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                  activeMatch?.id === m.id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
                }`}
              >
                <p className="text-sm font-bold truncate">{m.jdTitle}</p>
                {m.company && (
                  <p className={`text-xs truncate ${activeMatch?.id === m.id ? 'text-slate-300' : 'text-slate-500'}`}>
                    {m.company}
                  </p>
                )}
                <div className="flex gap-1.5 mt-2.5 flex-wrap">
                  <Badge tone="emerald">{m.summary.evidencedMatch} Evidenced</Badge>
                  <Badge tone="amber">{m.summary.partialMatch} Partial</Badge>
                  <Badge tone="rose">{m.summary.gap} Gap</Badge>
                </div>
              </button>
            ))}
          </div>

          {activeMatch && (
            <div className="lg:col-span-8 space-y-4">
              <Card className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{activeMatch.jdTitle}</h2>
                    {activeMatch.company && (
                      <p className="text-xs text-slate-500">{activeMatch.company}</p>
                    )}
                  </div>
                  <Button
                    variant="accent"
                    size="sm"
                    loading={generatingPlan}
                    onClick={() => handleGeneratePrepPlan(activeMatch)}
                  >
                    <Target className="h-4 w-4" /> Build 4-Week Prep Plan
                  </Button>
                </div>

                <MatchStackedBar
                  evidenced={activeMatch.summary.evidencedMatch}
                  partial={activeMatch.summary.partialMatch}
                  gap={activeMatch.summary.gap}
                  unknown={activeMatch.summary.unknown}
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {[
                    { label: 'Evidenced Match', count: activeMatch.summary.evidencedMatch, cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
                    { label: 'Partial Match', count: activeMatch.summary.partialMatch, cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                    { label: 'Gap', count: activeMatch.summary.gap, cls: 'bg-rose-50 text-rose-800 border-rose-200' },
                    { label: 'Unknown', count: activeMatch.summary.unknown, cls: 'bg-slate-50 text-slate-700 border-slate-200' },
                  ].map((tile) => (
                    <div key={tile.label} className={`p-3 rounded-xl border ${tile.cls}`}>
                      <p className="text-2xl font-extrabold">{tile.count}</p>
                      <p className="text-[11px] font-medium">{tile.label}</p>
                    </div>
                  ))}
                </div>

                {activeMatch.transferableSkills.length > 0 && (
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-blue-900">
                    <strong>Transferable foundations:</strong> {activeMatch.transferableSkills.join(' · ')}
                  </div>
                )}

                <div className="space-y-2.5 pt-2">
                  {activeMatch.items.map((item) => {
                    const tone =
                      item.status === 'evidenced_match'
                        ? 'emerald'
                        : item.status === 'partial_match'
                          ? 'amber'
                          : item.status === 'gap'
                            ? 'rose'
                            : 'neutral';
                    return (
                      <div
                        key={item.requirementId}
                        className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">{item.label}</span>
                            <Badge tone="neutral">{item.priority}</Badge>
                          </div>
                          <Badge tone={tone}>{MATCH_STATUS_META[item.status].label}</Badge>
                        </div>
                        <p className="text-xs text-slate-600">{item.explanation}</p>
                        {item.evidenceSources.length > 0 && (
                          <p className="text-[11px] text-slate-500">
                            <strong>Evidence:</strong> {item.evidenceSources.join(' · ')}
                          </p>
                        )}
                        <p className="text-[11px] font-medium text-blue-700">
                          Next: {item.suggestedAction}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
