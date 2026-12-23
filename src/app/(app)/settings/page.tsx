'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Download, RefreshCw, Trash2 } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import {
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
    updateProfile,
    resetDemoData,
    deleteAccountAndData,
    toast,
  } = useApp();

  if (!workspace) return null;

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete your Hireable data? This cannot be undone.')) return;
    await deleteAccountAndData();
    router.push('/');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        eyebrow="Account"
        title="Settings & privacy"
        description="Manage connected accounts, reminder preferences, and your personal data."
      />

      <LinkedAccountsCard />

      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#141619]">Privacy preferences</h2>
        <label className="flex items-center justify-between gap-4 text-xs cursor-pointer">
          <div>
            <p className="font-medium text-[#141619]">Smart analysis &amp; feedback</p>
            <p className="text-[#64676e] mt-0.5">
              Enable automated JD extraction, answer reviews, and resume suggestions.
            </p>
          </div>
          <input
            type="checkbox"
            checked={workspace.profile.privacy.allowAiAnalysis}
            onChange={(e) =>
              updateProfile({
                privacy: { ...workspace.profile.privacy, allowAiAnalysis: e.target.checked },
              })
            }
            className="h-4 w-4 accent-[#166534]"
          />
        </label>
        <label className="flex items-center justify-between gap-4 text-xs cursor-pointer pt-3 border-t border-[#efeee9]">
          <div>
            <p className="font-medium text-[#141619]">Connected portfolio sync</p>
            <p className="text-[#64676e] mt-0.5">
              Allow importing approved public projects from linked accounts.
            </p>
          </div>
          <input
            type="checkbox"
            checked={workspace.profile.privacy.allowExternalEvidenceSync}
            onChange={(e) =>
              updateProfile({
                privacy: { ...workspace.profile.privacy, allowExternalEvidenceSync: e.target.checked },
              })
            }
            className="h-4 w-4 accent-[#166534]"
          />
        </label>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#141619]">Reminders</h2>
        <Field label="Email reminder frequency">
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

      <Card className="p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#141619]">Data &amp; account</h2>
          <p className="text-xs text-[#64676e] mt-0.5">
            Download a copy of your profile or remove your account permanently.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              downloadJson(workspace, `hireable-export-${workspace.profile.uid}.json`);
              toast('Export downloaded.', 'success');
            }}
          >
            <Download className="h-3.5 w-3.5" /> Export data (JSON)
          </Button>
          {authMode === 'demo' && (
            <Button variant="secondary" size="sm" onClick={resetDemoData}>
              <RefreshCw className="h-3.5 w-3.5" /> Reset sample profile
            </Button>
          )}
          <Button variant="danger" size="sm" onClick={handleDelete}>
            <Trash2 className="h-3.5 w-3.5" /> Delete account
          </Button>
        </div>
      </Card>
    </div>
  );
}
