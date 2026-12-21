'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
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
import { CATEGORY_BY_ID, SKILLS_CATALOGUE } from '@shared/skill-catalogue';
import { computeProfileCompleteness } from '@shared/scoring';
import { createId } from '@/lib/utils';

const STEPS = ['Privacy & Basics', 'Education', 'Skills', 'Career Goals', 'Review'];

export default function OnboardingPage() {
  const router = useRouter();
  const { workspace, updateWorkspace, updateProfile, syncSubcollection, toast } = useApp();
  const [step, setStep] = useState(0);

  const [fullName, setFullName] = useState(workspace?.profile.fullName || '');
  const [headline, setHeadline] = useState(workspace?.profile.headline || '');
  const [location, setLocation] = useState(workspace?.profile.location || '');
  const [careerStage, setCareerStage] = useState(workspace?.profile.careerStage || 'student');
  const [summary, setSummary] = useState(workspace?.profile.summary || '');
  const [allowAi, setAllowAi] = useState(workspace?.profile.privacy.allowAiAnalysis ?? true);

  const [institution, setInstitution] = useState(workspace?.education[0]?.institution || '');
  const [degree, setDegree] = useState(workspace?.education[0]?.degree || 'B.Tech');
  const [fieldOfStudy, setFieldOfStudy] = useState(workspace?.education[0]?.fieldOfStudy || '');
  const [gradYear, setGradYear] = useState(workspace?.education[0]?.endDate || '2027-05');

  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>(
    workspace?.userSkills.map((s) => s.skillId) || ['python', 'sql', 'git', 'communication']
  );

  const [rolesText, setRolesText] = useState(
    workspace?.profile.targetRoles.join(', ') || 'Software Development Engineer, Full-Stack Developer'
  );
  const [locationsText, setLocationsText] = useState(
    workspace?.profile.preferredLocations.join(', ') || 'Bengaluru, Remote'
  );
  const [industriesText, setIndustriesText] = useState(
    workspace?.profile.targetIndustries.join(', ') || 'SaaS, FinTech, AI'
  );

  if (!workspace) return null;

  const toggleSkill = (id: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const commitCurrentStep = () => {
    const now = new Date().toISOString();
    if (step === 0) {
      updateProfile({
        fullName: fullName.trim() || workspace.profile.fullName,
        headline: headline.trim(),
        location: location.trim(),
        careerStage,
        summary: summary.trim(),
        privacy: {
          ...workspace.profile.privacy,
          allowAiAnalysis: allowAi,
          acceptedAt: now,
        },
      });
    } else if (step === 1 && institution.trim()) {
      const edu = {
        id: workspace.education[0]?.id || createId('edu'),
        institution: institution.trim(),
        degree: degree.trim() || 'Degree',
        fieldOfStudy: fieldOfStudy.trim(),
        startDate: workspace.education[0]?.startDate || '',
        endDate: gradYear.trim(),
        isCurrent: true,
        grade: workspace.education[0]?.grade || '',
        highlights: workspace.education[0]?.highlights || [],
      };
      updateWorkspace((prev) => ({
        ...prev,
        education: [edu, ...prev.education.filter((e) => e.id !== edu.id)],
      }));
      syncSubcollection('education', edu);
    } else if (step === 2) {
      updateWorkspace((prev) => {
        const existingMap = new Map(prev.userSkills.map((s) => [s.skillId, s]));
        const nextSkills = selectedSkillIds.map((id) => {
          const existing = existingMap.get(id);
          if (existing) return existing;
          const cat = SKILLS_CATALOGUE.find((s) => s.id === id);
          const categoryName = cat ? CATEGORY_BY_ID.get(cat.categoryId)?.name || 'General' : 'General';
          const item = {
            skillId: id,
            skillName: cat?.name || id,
            categoryId: cat?.categoryId || 'soft-skills',
            categoryName,
            isCustom: false,
            proficiency: 'basic' as const,
            yearsExperience: 0.5,
            lastUsedDate: now.slice(0, 7),
            classification: 'secondary' as const,
            interest: 'medium' as const,
            evidenceIds: [],
            assessmentCount: 0,
            updatedAt: now,
          };
          syncSubcollection('userSkills', item);
          return item;
        });
        return { ...prev, userSkills: nextSkills };
      });
    } else if (step === 3) {
      const splitList = (t: string) =>
        t
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      updateProfile({
        targetRoles: splitList(rolesText),
        preferredLocations: splitList(locationsText),
        targetIndustries: splitList(industriesText),
      });
    }
  };

  const handleNext = () => {
    commitCurrentStep();
    if (step < STEPS.length - 1) setStep((s) => s + 1);
  };

  const handleFinish = () => {
    updateProfile({ onboardingCompleted: true });
    toast('Onboarding complete! Your dashboard is ready.', 'success');
    router.push('/dashboard');
  };

  const completeness = computeProfileCompleteness(workspace);

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader
        eyebrow="Journey 1 · Onboarding"
        title="Set up your Hireable identity"
        description="Build the foundation for adaptive assessments, accurate JD matching, and truthful resumes."
      />

      {/* Stepper */}
      <div className="mb-6 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-slate-600">
          <span>
            Step {step + 1} of {STEPS.length}: <strong className="text-slate-900">{STEPS[step]}</strong>
          </span>
          <span>{Math.round(((step + 1) / STEPS.length) * 100)}%</span>
        </div>
        <ProgressBar value={((step + 1) / STEPS.length) * 100} tone="slate" />
      </div>

      <Card className="p-6 sm:p-7">
        {step === 0 && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full Name">
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </Field>
              <Field label="Career Stage">
                <Select
                  value={careerStage}
                  onChange={(e) => setCareerStage(e.target.value as typeof careerStage)}
                >
                  <option value="student">College Student</option>
                  <option value="fresh_graduate">Fresh Graduate</option>
                  <option value="early_career">Early-Career Professional</option>
                </Select>
              </Field>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Headline" hint="e.g. Final-Year CS Student · Backend & AI">
                <Input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Your concise role headline" />
              </Field>
              <Field label="Current Location">
                <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Bengaluru, India" />
              </Field>
            </div>
            <Field label="Short Professional Summary">
              <Textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="2–3 truthful sentences about what you study, build, and aim to work on."
              />
            </Field>
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={allowAi}
                onChange={(e) => setAllowAi(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-slate-900"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Privacy Choice: Enable AI-assisted analysis
                </strong>
                Allow Hireable to analyse your profile, descriptive answers, and uploaded JDs. You remain in full control and can export or delete your data anytime.
              </span>
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Add your most recent degree now — you can add multiple education records, experience, and projects anytime in Profile.
            </p>
            <Field label="Institution / University">
              <Input
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g. National Institute of Technology"
              />
            </Field>
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Degree">
                <Input value={degree} onChange={(e) => setDegree(e.target.value)} placeholder="B.Tech" />
              </Field>
              <Field label="Field of Study">
                <Input
                  value={fieldOfStudy}
                  onChange={(e) => setFieldOfStudy(e.target.value)}
                  placeholder="Computer Science"
                />
              </Field>
              <Field label="Expected Graduation">
                <Input value={gradYear} onChange={(e) => setGradYear(e.target.value)} placeholder="2027-05" />
              </Field>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-600">
                Select starter skills you have worked with. You can declare proficiency, years, and link evidence next.
              </p>
              <Badge tone="blue">{selectedSkillIds.length} selected</Badge>
            </div>
            <div className="flex flex-wrap gap-2 max-h-72 overflow-y-auto p-1">
              {SKILLS_CATALOGUE.slice(0, 36).map((skill) => {
                const selected = selectedSkillIds.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkill(skill.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {skill.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <Field label="Target Roles" hint="Comma-separated roles you are preparing for">
              <Input value={rolesText} onChange={(e) => setRolesText(e.target.value)} />
            </Field>
            <Field label="Preferred Locations" hint="Comma-separated cities or Remote">
              <Input value={locationsText} onChange={(e) => setLocationsText(e.target.value)} />
            </Field>
            <Field label="Target Industries" hint="Comma-separated sectors of interest">
              <Input value={industriesText} onChange={(e) => setIndustriesText(e.target.value)} />
            </Field>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/70 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-emerald-900">Profile readiness check</p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  You can enrich projects, experience, and take adaptive assessments right after entering the dashboard.
                </p>
              </div>
              <span className="text-2xl font-extrabold text-emerald-700">{completeness.percent}%</span>
            </div>

            <div className="space-y-2">
              {completeness.checks.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <CheckCircle2
                      className={`h-4 w-4 ${c.done ? 'text-emerald-500' : 'text-slate-300'}`}
                    />
                    {c.label}
                  </span>
                  <Badge tone={c.done ? 'emerald' : 'neutral'}>{c.done ? 'Done' : 'Next'}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-100">
          <Button
            variant="ghost"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={handleNext}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="accent" onClick={handleFinish}>
              Launch Dashboard <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
