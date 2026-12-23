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
  ClipboardCheck,
  Target,
  User,
  X,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { cn } from '@/lib/utils';
import { FloatingAssistant } from '@/components/assistant/floating-assistant';
import { SectionGuide } from '@/components/assistant/section-guide';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/skills', label: 'Skills & Evidence', icon: Layers },
  { href: '/assessments', label: 'Assessments', icon: ClipboardCheck },
  { href: '/jobs', label: 'Job Match', icon: Briefcase },
  { href: '/prep', label: 'Study Plan', icon: Target },
  { href: '/interviews', label: 'Interviews', icon: Mic },
  { href: '/resume', label: 'Resume', icon: FileText },
  { href: '/assistant', label: 'Assistant', icon: MessageSquare },
];

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="Hireable logo"
        className="h-8 w-8 rounded-lg object-contain bg-white border border-[#e6e5e0] p-0.5 shrink-0"
      />
      {!compact && (
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#141619]">
          Hireable
        </span>
      )}
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { workspace, authMode, signOut } = useApp();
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
    <div className="flex flex-col h-full bg-white border-r border-[#e6e5e0]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#efeee9]">
        <Link href="/dashboard" className="focus:outline-none">
          <BrandMark />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[#64676e] hover:bg-[#f4f3ef]"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors',
                active
                  ? 'bg-[#f4f3ef] text-[#141619]'
                  : 'text-[#64676e] hover:bg-[#f9f9f7] hover:text-[#141619]'
              )}
            >
              <Icon
                className={cn('h-4 w-4 shrink-0', active ? 'text-[#166534]' : 'text-[#8c8f96]')}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#efeee9] space-y-0.5">
          <Link
            href="/onboarding"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors',
              pathname === '/onboarding'
                ? 'bg-[#f4f3ef] text-[#141619]'
                : 'text-[#64676e] hover:bg-[#f9f9f7] hover:text-[#141619]'
            )}
          >
            <Compass className="h-4 w-4 shrink-0 text-[#8c8f96]" />
            <span>Setup Guide</span>
          </Link>
          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors',
              pathname === '/settings'
                ? 'bg-[#f4f3ef] text-[#141619]'
                : 'text-[#64676e] hover:bg-[#f9f9f7] hover:text-[#141619]'
            )}
          >
            <Settings className="h-4 w-4 shrink-0 text-[#8c8f96]" />
            <span>Settings</span>
          </Link>
        </div>
      </nav>

      {/* Clean Account Footer — no internal tech badges */}
      <div className="p-3 border-t border-[#efeee9]">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="h-8 w-8 rounded-full bg-[#141619] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#141619] truncate">
              {workspace?.profile.fullName}
            </p>
            <p className="text-[11px] text-[#757880] truncate">
              {workspace?.profile.targetRoles[0] || workspace?.profile.email}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded-md text-[#757880] hover:text-[#991b1b] hover:bg-[#fbeeed] transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f9f9f7]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#141619]/35"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[85vw] h-full z-10 shadow-xl">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 backdrop-blur border-b border-[#e6e5e0] flex items-center justify-between no-print">
          <Link href="/dashboard">
            <BrandMark />
          </Link>
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-md text-[#3b3e45] hover:bg-[#f4f3ef]"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {authMode === 'demo' && (
          <div className="bg-[#f4f3ef] border-b border-[#e6e5e0] px-4 sm:px-8 py-2 flex items-center justify-between gap-3 text-xs text-[#45484f] no-print">
            <span>
              You are viewing a sample profile. Sign in anytime to save your own work.
            </span>
            <Link
              href="/auth"
              className="font-medium text-[#141619] underline underline-offset-2 whitespace-nowrap hover:text-[#166534]"
            >
              Sign in
            </Link>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 lg:py-9">
          {children}
        </main>
      </div>

      <FloatingAssistant />
      <SectionGuide />
    </div>
  );
}
