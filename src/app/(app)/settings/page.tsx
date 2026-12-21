'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Download, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
  Badge,
  Button,
  Card,
  Field,
  PageHeader,
  Select,
} from '@/components/ui/primitives';
import { downloadJson } from '@/lib/utils';
import { LinkedAccountsCard } from '@/components/integrations/linked-accounts-card';

export default function SettingsPage() {
  const router = useRouter();
  const {
    workspace,
    authMode,
    systemStatus,
    updateProfile,
    resetDemoData,
    deleteAccountAndData,
    toast,
  } = useApp();

  if (!workspace) return null;

  const handleDelete = async () => {
    if (!window.confirm('Permanently clear your Hireable data? This cannot be undone.')) return;
    await deleteAccountAndData();
    router.push('/');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        eyebrow="Control & Transparency"
        title="Privacy, notifications & environment"
        description="You stay in full control of your personal data, AI analysis permissions, and reminder preferences."
      />

      {/* System Status */}
      <Card className="p-6 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Runtime Configuration</h2>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-slate-600 font-medium">Data Layer</span>
            <Badge tone={authMode === 'firebase' ? 'emerald' : 'amber'}>
              {authMode === 'firebase'
                ? systemStatus.emulatorEnabled
                  ? 'Firebase Emulator'
                  : 'Cloud Firestore'
                : authMode === 'demo'
                  ? 'Demo LocalStorage'
                  : 'LocalStorage'}
            </Badge>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-slate-600 font-medium">Firestore Region</span>
            <Badge tone="neutral">{systemStatus.region}</Badge>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-slate-600 font-medium">AI Provider</span>
            <Badge tone={systemStatus.aiProvider === 'gemini' ? 'blue' : 'neutral'}>
              {systemStatus.aiProvider === 'gemini' ? systemStatus.aiModel : 'Local Fallback'}
            </Badge>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-slate-600 font-medium">Facial Inference</span>
            <Badge tone="emerald">Never Used</Badge>
          </div>
        </div>
      </Card>

      {/* Linked Accounts: Google, GitHub, LinkedIn & Portfolio */}
      <LinkedAccountsCard />

      {/* Privacy Preferences */}
      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" /> Privacy Choices
        </h2>
        <label className="flex items-center justify-between gap-4 text-xs cursor-pointer">
          <div>
            <p className="font-semibold text-slate-900">Allow AI-assisted analysis</p>
            <p className="text-slate-500">Enables JD extraction, rubric grading, prep plans, and bullet refinement.</p>
          </div>
          <input
            type="checkbox"
            checked={workspace.profile.privacy.allowAiAnalysis}
            onChange={(e) =>
              updateProfile({
                privacy: { ...workspace.profile.privacy, allowAiAnalysis: e.target.checked },
              })
            }
            className="h-4 w-4 accent-slate-900"
          />
        </label>
        <label className="flex items-center justify-between gap-4 text-xs cursor-pointer pt-3 border-t border-slate-100">
          <div>
            <p className="font-semibold text-slate-900">Allow external evidence sync (V1)</p>
            <p className="text-slate-500">Controls future GitHub/portfolio connectors. Uses minimal OAuth scopes only.</p>
          </div>
          <input
            type="checkbox"
            checked={workspace.profile.privacy.allowExternalEvidenceSync}
            onChange={(e) =>
              updateProfile({
                privacy: { ...workspace.profile.privacy, allowExternalEvidenceSync: e.target.checked },
              })
            }
            className="h-4 w-4 accent-slate-900"
          />
        </label>
      </Card>

      {/* Notification Preferences */}
      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Notification Preferences</h2>
        <Field label="Reminder Frequency">
          <Select
            className="max-w-xs"
            value={workspace.profile.notifications.frequency}
            onChange={(e) =>
              updateProfile({
                notifications: {
                  ...workspace.profile.notifications,
                  frequency: e.target.value as 'daily' | 'weekly' | 'off',
                },
              })
            }
          >
            <option value="daily">Daily practice nudge</option>
            <option value="weekly">Weekly summary</option>
            <option value="off">Off</option>
          </Select>
        </Field>
      </Card>

      {/* Export & Deletion */}
      <Card className="p-6 space-y-4 border-rose-200/70">
        <h2 className="text-sm font-bold text-slate-900">Data Portability & Account Deletion</h2>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              downloadJson(workspace, `hireable-export-${workspace.profile.uid}.json`);
              toast('Full workspace exported as JSON.', 'success');
            }}
          >
            <Download className="h-4 w-4" /> Export All Data (JSON)
          </Button>
          {authMode === 'demo' && (
            <Button variant="secondary" size="sm" onClick={resetDemoData}>
              <RefreshCw className="h-4 w-4" /> Reset Sample Data
            </Button>
          )}
          <Button variant="danger" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" /> Delete Account & Data
          </Button>
        </div>
      </Card>
    </div>
  );
}
