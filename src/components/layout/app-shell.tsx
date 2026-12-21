'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Briefcase,
  Compass,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Settings,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/primitives';
import { FloatingAssistant } from '@/components/assistant/floating-assistant';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/skills', label: 'Skills & Evidence', icon: Layers },
  { href: '/assessments', label: 'Assessments', icon: Sparkles },
  { href: '/jobs', label: 'Jobs & Gaps', icon: Briefcase },
  { href: '/prep', label: 'Prep Plan', icon: Target },
  { href: '/interviews', label: 'Mock Interviews', icon: Mic },
  { href: '/resume', label: 'Resume Studio', icon: FileText },
  { href: '/assistant', label: 'Career Assistant', icon: MessageSquare },
];

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="h-8 w-8 rounded-xl bg-slate-900 flex items-center justify-center relative shrink-0 shadow-xs">
        <span className="text-white font-bold text-sm leading-none tracking-tight">H</span>
        <span className="h-2 w-2 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5 ring-2 ring-white" />
      </span>
      {!compact && (
        <span className="text-base font-bold tracking-tight text-slate-900">
          Hireable
        </span>
      )}
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { workspace, authMode, systemStatus, signOut } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  const initials = (workspace?.profile.fullName || 'H')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
        <Link href="/dashboard" className="focus:outline-none">
          <BrandMark />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Primary">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Career Loop
        </p>
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-emerald-300' : 'text-slate-400')} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-100 space-y-0.5">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Account
          </p>
          <Link
            href="/onboarding"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
              pathname === '/onboarding'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            )}
          >
            <Compass className="h-4 w-4 shrink-0 text-slate-400" />
            <span>Guided Setup</span>
          </Link>
          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
              pathname === '/settings'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            )}
          >
            <Settings className="h-4 w-4 shrink-0 text-slate-400" />
            <span>Privacy & Settings</span>
          </Link>
        </div>
      </nav>

      {/* Transparent Mode Status */}
      <div className="p-3 border-t border-slate-100 space-y-2.5">
        <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700">Data Store</span>
            <Badge tone={authMode === 'firebase' ? 'emerald' : 'amber'}>
              {authMode === 'firebase'
                ? systemStatus.emulatorEnabled
                  ? 'Emulator'
                  : 'Firestore'
                : authMode === 'demo'
                  ? 'Demo Local'
                  : 'Local'}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700">AI Engine</span>
            <Badge tone={systemStatus.aiProvider === 'gemini' ? 'blue' : 'neutral'}>
              {systemStatus.aiProvider === 'gemini' ? 'Gemini Live' : 'Fallback'}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="h-9 w-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {workspace?.profile.fullName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {workspace?.profile.targetRoles[0] || workspace?.profile.email}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f7f8fa]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 backdrop-blur border-b border-slate-200/80 flex items-center justify-between no-print">
          <Link href="/dashboard">
            <BrandMark />
          </Link>
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {authMode === 'demo' && (
          <div className="bg-amber-50/90 border-b border-amber-200/70 px-4 sm:px-8 py-2 flex items-center justify-between gap-3 text-xs text-amber-900 no-print">
            <span>
              <strong>Sample preview mode:</strong> Exploring with Aarav Sharma’s example data stored locally in your browser.
              {systemStatus.aiProvider === 'fallback' && ' AI features use the transparent local fallback until GEMINI_API_KEY is added.'}
            </span>
            <Link
              href="/settings"
              className="font-semibold underline underline-offset-2 whitespace-nowrap hover:text-amber-950"
            >
              Configure / Reset
            </Link>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </main>
      </div>

      {/* Persistent floating AI assistant for doubts across every page */}
      <FloatingAssistant />
    </div>
  );
}
