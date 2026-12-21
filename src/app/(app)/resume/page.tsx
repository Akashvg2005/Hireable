'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  FileText,
  FileUp,
  Plus,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { evaluateATSHeuristic } from '@shared/scoring';
import { RESUME_TEMPLATES } from '@shared/resume-templates';
import type { ResumeDocument, ResumeTemplateId } from '@shared/types';
import { createId } from '@/lib/utils';
import { authedFetch } from '@/lib/security/api-client';

export default function ResumeStudioPage() {
  const { workspace, updateWorkspace, syncSubcollection, toast } = useApp();
  const [activeId, setActiveId] = useState<string>(workspace?.resumes[0]?.id || '');
  const [rewriting, setRewriting] = useState(false);
  const [rewriteSuggestion, setRewriteSuggestion] = useState<{
    original: string;
    rewritten: string;
    integrityNote: string;
    changesSummary: string;
    apply: () => void;
  } | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);

  const activeResume = useMemo(
    () =>
      workspace?.resumes.find((r) => r.id === activeId) || workspace?.resumes[0] || null,
    [workspace?.resumes, activeId]
  );

  const targetJd = workspace?.jobDescriptions.find(
    (j) => j.id === activeResume?.targetJdId
  );

  const atsResult = useMemo(() => {
    if (!activeResume) return null;
    const keywords = targetJd
      ? targetJd.requirements
          .filter((r) => r.category === 'skill' || r.category === 'soft_skill')
          .map((r) => r.label)
      : [];
    return evaluateATSHeuristic(activeResume.content, keywords);
  }, [activeResume, targetJd]);

  if (!workspace) return null;

  const buildFromProfile = (): ResumeDocument => {
    const now = new Date().toISOString();
    const byCat = new Map<string, string[]>();
    for (const s of workspace.userSkills) {
      const list = byCat.get(s.categoryName) || [];
      list.push(s.skillName);
      byCat.set(s.categoryName, list);
    }
    const links: Array<{ label: string; url: string }> = [];
    if (workspace.profile.githubUrl) links.push({ label: 'GitHub', url: workspace.profile.githubUrl });
    if (workspace.profile.linkedinUrl) links.push({ label: 'LinkedIn', url: workspace.profile.linkedinUrl });
    if (workspace.profile.portfolioUrl) links.push({ label: 'Portfolio', url: workspace.profile.portfolioUrl });

    return {
      id: createId('res'),
      title: `${workspace.profile.targetRoles[0] || 'General'} Resume`,
      targetRole: workspace.profile.targetRoles[0] || '',
      targetJdId: workspace.jobDescriptions[0]?.id,
      templateId: 'compact_ats',
      versionNumber: workspace.resumes.length + 1,
      content: {
        fullName: workspace.profile.fullName,
        headline: workspace.profile.headline,
        email: workspace.profile.email,
        phone: workspace.profile.phone,
        location: workspace.profile.location,
        links,
        summary: workspace.profile.summary,
        education: [...workspace.education],
        experience: [...workspace.experience],
        projects: [...workspace.projects],
        skillGroups: Array.from(byCat.entries()).map(([category, skills]) => ({
          category,
          skills,
        })),
        certifications: [...workspace.certifications],
        achievements: [...workspace.achievements],
      },
      createdAt: now,
      updatedAt: now,
    };
  };

  const handleCreateFromProfile = () => {
    const doc = buildFromProfile();
    updateWorkspace((p) => ({ ...p, resumes: [doc, ...p.resumes] }));
    syncSubcollection('resumes', doc);
    setActiveId(doc.id);
    toast('Created role-specific resume from your profile.', 'success');
  };

  const updateActive = (fn: (r: ResumeDocument) => ResumeDocument) => {
    if (!activeResume) return;
    updateWorkspace((p) => ({
      ...p,
      resumes: p.resumes.map((r) => {
        if (r.id !== activeResume.id) return r;
        const next = { ...fn(r), updatedAt: new Date().toISOString() };
        syncSubcollection('resumes', next);
        return next;
      }),
    }));
  };

  const handleRewrite = async (
    text: string,
    kind: 'bullet' | 'summary',
    applyFn: (rewritten: string) => void
  ) => {
    if (text.trim().length < 5) return;
    setRewriting(true);
    try {
      const res = await authedFetch('/api/ai/rewrite-bullet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          kind,
          targetRole: activeResume?.targetRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Rewrite failed');
      setRewriteSuggestion({
        original: text,
        rewritten: json.data.rewritten,
        changesSummary: json.data.changesSummary,
        integrityNote: json.data.integrityNote,
        apply: () => {
          applyFn(json.data.rewritten);
          setRewriteSuggestion(null);
          toast('Updated with truthful rewrite.', 'success');
        },
      });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Rewrite failed', 'error');
    } finally {
      setRewriting(false);
    }
  };

  const handleImportResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authedFetch('/api/resume/parse', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Import failed');
      toast(
        `Read ${file.name} — detected ${json.detectedSkills?.length || 0} skill keyword(s).`,
        'success'
      );
      if (!activeResume) {
        const doc = buildFromProfile();
        doc.content.email = doc.content.email || json.email || '';
        doc.content.phone = doc.content.phone || json.phone || '';
        updateWorkspace((p) => ({ ...p, resumes: [doc, ...p.resumes] }));
        setActiveId(doc.id);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportDocx = async () => {
    if (!activeResume) return;
    setExportingDocx(true);
    try {
      const res = await authedFetch('/api/resume/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activeResume),
      });
      if (!res.ok) throw new Error('DOCX export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeResume.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'resume'}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('DOCX exported successfully!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'DOCX export failed', 'error');
    } finally {
      setExportingDocx(false);
    }
  };

  const c = activeResume?.content;
  const tpl = activeResume?.templateId || 'compact_ats';

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          eyebrow="Journey 5 · Resume Studio"
          title="Truthful, role-specific resumes"
          description="Generate from approved profile evidence, refine wording without fabricating facts, check internal ATS heuristics, and export PDF or DOCX."
          actions={
            <>
              <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                <FileUp className="h-3.5 w-3.5" /> Import PDF/DOCX
                <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleImportResume} />
              </label>
              <Button size="sm" variant="secondary" onClick={handleCreateFromProfile}>
                <Plus className="h-3.5 w-3.5" /> New Version
              </Button>
              {activeResume && (
                <>
                  <Button size="sm" variant="secondary" onClick={() => window.print()}>
                    <Printer className="h-3.5 w-3.5" /> Export PDF
                  </Button>
                  <Button size="sm" loading={exportingDocx} onClick={handleExportDocx}>
                    <Download className="h-3.5 w-3.5" /> Export DOCX
                  </Button>
                </>
              )}
            </>
          }
        />
      </div>

      {!activeResume || !c ? (
        <Card className="p-10 text-center space-y-3">
          <FileText className="h-8 w-8 mx-auto text-slate-400" />
          <h3 className="text-base font-bold text-slate-900">Create your first resume</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Import your approved education, projects, experience, and skills straight from your Hireable profile.
          </p>
          <Button onClick={handleCreateFromProfile}>Generate from Profile</Button>
        </Card>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Editor & ATS Heuristic Panel */}
          <div className="lg:col-span-5 space-y-4 no-print">
            <Card className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Resume Version">
                  <Select
                    value={activeResume.id}
                    onChange={(e) => setActiveId(e.target.value)}
                  >
                    {workspace.resumes.map((r) => (
                      <option key={r.id} value={r.id}>{r.title}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Template">
                  <Select
                    value={activeResume.templateId}
                    onChange={(e) =>
                      updateActive((r) => ({ ...r, templateId: e.target.value as ResumeTemplateId }))
                    }
                  >
                    {RESUME_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Target Role">
                  <Input
                    value={activeResume.targetRole}
                    onChange={(e) => updateActive((r) => ({ ...r, targetRole: e.target.value }))}
                  />
                </Field>
                <Field label="Compare Against JD">
                  <Select
                    value={activeResume.targetJdId || ''}
                    onChange={(e) =>
                      updateActive((r) => ({ ...r, targetJdId: e.target.value || undefined }))
                    }
                  >
                    <option value="">General (no JD)</option>
                    {workspace.jobDescriptions.map((j) => (
                      <option key={j.id} value={j.id}>{j.title}</option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Summary">
                <Textarea
                  rows={3}
                  value={c.summary}
                  onChange={(e) =>
                    updateActive((r) => ({ ...r, content: { ...r.content, summary: e.target.value } }))
                  }
                />
              </Field>
              <div className="flex items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  loading={rewriting}
                  onClick={() =>
                    handleRewrite(c.summary, 'summary', (val) =>
                      updateActive((r) => ({ ...r, content: { ...r.content, summary: val } }))
                    )
                  }
                >
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" /> Refine Summary
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const refreshed = buildFromProfile();
                    updateActive((r) => ({ ...r, content: refreshed.content }));
                    toast('Synced latest profile records into resume.', 'info');
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Sync Profile
                </Button>
              </div>

              {c.experience[0] && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Refine top bullet ({c.experience[0].role})
                  </p>
                  {c.experience[0].bullets.slice(0, 2).map((b, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <Textarea
                        rows={2}
                        value={b}
                        onChange={(e) =>
                          updateActive((r) => {
                            const exp = [...r.content.experience];
                            const bullets = [...exp[0].bullets];
                            bullets[idx] = e.target.value;
                            exp[0] = { ...exp[0], bullets };
                            return { ...r, content: { ...r.content, experience: exp } };
                          })
                        }
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={rewriting}
                        onClick={() =>
                          handleRewrite(b, 'bullet', (val) =>
                            updateActive((r) => {
                              const exp = [...r.content.experience];
                              const bullets = [...exp[0].bullets];
                              bullets[idx] = val;
                              exp[0] = { ...exp[0], bullets };
                              return { ...r, content: { ...r.content, experience: exp } };
                            })
                          )
                        }
                      >
                        <Sparkles className="h-3 w-3 text-blue-600" /> Ethical Rewrite
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {rewriteSuggestion && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-2 text-xs">
                  <p className="font-bold text-blue-900 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" /> Suggested Truthful Edit
                  </p>
                  <p className="text-slate-800 bg-white p-2.5 rounded-lg border border-blue-100">
                    {rewriteSuggestion.rewritten}
                  </p>
                  <p className="text-[11px] text-blue-800">{rewriteSuggestion.changesSummary}</p>
                  <p className="text-[10px] text-slate-600">{rewriteSuggestion.integrityNote}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="accent" onClick={rewriteSuggestion.apply}>Apply</Button>
                    <Button size="sm" variant="ghost" onClick={() => setRewriteSuggestion(null)}>Dismiss</Button>
                  </div>
                </div>
              )}
            </Card>

            {/* Internal ATS Heuristic Panel */}
            {atsResult && (
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Internal ATS Heuristic</h3>
                    <p className="text-[10px] text-slate-500">{atsResult.disclaimer}</p>
                  </div>
                  <span className="text-2xl font-extrabold text-slate-900">
                    {atsResult.heuristicScore}
                  </span>
                </div>
                <ProgressBar
                  value={atsResult.heuristicScore}
                  tone={atsResult.heuristicScore >= 75 ? 'emerald' : 'amber'}
                />
                {atsResult.missingKeywords.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-700">Missing JD Keywords (include only if genuine)</p>
                    <div className="flex flex-wrap gap-1">
                      {atsResult.missingKeywords.slice(0, 8).map((k) => (
                        <Badge key={k} tone="amber">{k}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {atsResult.suggestions.length > 0 && (
                  <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside pt-1">
                    {atsResult.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                )}
              </Card>
            )}
          </div>

          {/* Right Live Paper Preview */}
          <div className="lg:col-span-7">
            <Card
              className={`print-area p-8 sm:p-10 bg-white shadow-md border-slate-200 space-y-5 ${
                tpl === 'clean_executive' ? 'font-serif' : 'font-sans'
              }`}
            >
              <header
                className={`pb-4 ${
                  tpl === 'modern_technical'
                    ? 'border-b-2 border-slate-900'
                    : 'border-b border-slate-200'
                }`}
              >
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{c.fullName}</h2>
                {c.headline && (
                  <p className={`text-sm mt-0.5 ${tpl === 'modern_technical' ? 'text-blue-700 font-medium' : 'text-slate-600'}`}>
                    {c.headline}
                  </p>
                )}
                <p className="text-[11px] text-slate-500 mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5">
                  {[c.email, c.phone, c.location, ...c.links.map((l) => l.url)]
                    .filter(Boolean)
                    .join('  •  ')}
                </p>
              </header>

              {c.summary && (
                <section className="space-y-1">
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800 border-b border-slate-100 pb-1">
                    Summary
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{c.summary}</p>
                </section>
              )}

              {c.education.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800 border-b border-slate-100 pb-1">
                    Education
                  </h3>
                  {c.education.map((edu) => (
                    <div key={edu.id} className="text-xs">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{edu.degree}{edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}</span>
                        <span className="font-normal text-slate-500">
                          {edu.startDate} – {edu.isCurrent ? 'Present' : edu.endDate}
                        </span>
                      </div>
                      <p className="text-slate-600">{edu.institution}{edu.grade ? ` · ${edu.grade}` : ''}</p>
                    </div>
                  ))}
                </section>
              )}

              {c.skillGroups.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800 border-b border-slate-100 pb-1">
                    Skills
                  </h3>
                  <div className="space-y-1 text-xs text-slate-700">
                    {c.skillGroups.map((g) => (
                      <p key={g.category}>
                        <strong className="text-slate-900">{g.category}:</strong> {g.skills.join(', ')}
                      </p>
                    ))}
                  </div>
                </section>
              )}

              {c.experience.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800 border-b border-slate-100 pb-1">
                    Experience
                  </h3>
                  {c.experience.map((exp) => (
                    <div key={exp.id} className="text-xs space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{exp.role} — {exp.company}</span>
                        <span className="font-normal text-slate-500">
                          {exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate}
                        </span>
                      </div>
                      <ul className="list-disc list-inside text-slate-700 space-y-0.5 leading-relaxed">
                        {exp.bullets.map((b, i) => <li key={i}>{b}</li>)}
                      </ul>
                    </div>
                  ))}
                </section>
              )}

              {c.projects.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800 border-b border-slate-100 pb-1">
                    Projects
                  </h3>
                  {c.projects.map((p) => (
                    <div key={p.id} className="text-xs space-y-0.5">
                      <p className="font-bold text-slate-900">
                        {p.title}{p.role ? <span className="font-normal text-slate-500"> · {p.role}</span> : null}
                      </p>
                      <p className="text-slate-700">{p.description}</p>
                      {p.highlights.length > 0 && (
                        <ul className="list-disc list-inside text-slate-600 space-y-0.5">
                          {p.highlights.map((h, i) => <li key={i}>{h}</li>)}
                        </ul>
                      )}
                    </div>
                  ))}
                </section>
              )}

              {c.certifications.length > 0 && (
                <section className="space-y-1">
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800 border-b border-slate-100 pb-1">
                    Certifications
                  </h3>
                  <ul className="list-disc list-inside text-xs text-slate-700">
                    {c.certifications.map((cert) => (
                      <li key={cert.id}>
                        <strong>{cert.name}</strong>{cert.issuer ? ` — ${cert.issuer}` : ''}{cert.issueDate ? ` (${cert.issueDate})` : ''}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
