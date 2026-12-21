'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { AppShell } from '@/components/layout/app-shell';

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const { ready, workspace } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (ready && !workspace) {
      router.replace('/auth');
    }
  }, [ready, workspace, router]);

  if (!ready || !workspace) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-slate-900" />
        <p className="text-xs font-medium">Loading your Hireable workspace…</p>
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
