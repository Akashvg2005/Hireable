'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Info, Sparkles } from 'lucide-react';
import { BrandMark } from '@/components/layout/app-shell';
import { Badge, Button, Card, Field, Input } from '@/components/ui/primitives';
import { useApp } from '@/components/providers/app-provider';

export default function AuthPage() {
  const router = useRouter();
  const {
    workspace,
    systemStatus,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signInWithGitHub,
    signInWithLinkedIn,
    startDemoMode,
    startFreshLocal,
    toast,
  } = useApp();

  const [tab, setTab] = useState<'signin' | 'signup'>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (workspace) {
      router.replace(workspace.profile.onboardingCompleted ? '/dashboard' : '/onboarding');
    }
  }, [workspace, router]);

  const firebaseLive = systemStatus.firebaseConfigured || systemStatus.emulatorEnabled;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (firebaseLive) {
        if (tab === 'signup') {
          await signUpWithEmail(fullName.trim() || 'Hireable Member', email.trim(), password);
          toast('Account created! Let’s complete onboarding.', 'success');
        } else {
          await signInWithEmail(email.trim(), password);
          toast('Signed in successfully.', 'success');
        }
      } else {
        // Zero-config local preview mode
        startFreshLocal(
          fullName.trim() || email.split('@')[0] || 'Hireable Member',
          email.trim() || 'member@local.preview'
        );
        toast('Started a fresh local profile.', 'success');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (fn: () => Promise<void>) => {
    setError('');
    setLoading(true);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OAuth sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
          <BrandMark />
        </div>

        <Card className="p-6 sm:p-7 space-y-5">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {tab === 'signup' ? 'Create your career workspace' : 'Welcome back'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Persistent identity, skill validation, JD gap analysis, and truthful resumes.
            </p>
          </div>

          {!firebaseLive && (
            <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200/70 flex gap-2.5 text-xs text-blue-900">
              <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Local preview mode active</p>
                <p className="text-blue-800/90 mt-0.5">
                  No Firebase credentials detected yet. Data saves locally in your browser until you connect Firebase Emulator or a live project (<code className="font-mono">asia-south1</code>).
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
            {(['signup', 'signin'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  tab === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {t === 'signup' ? 'Create Account' : 'Sign In'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === 'signup' && (
              <Field label="Full Name">
                <Input
                  required
                  placeholder="e.g. Priya Nair"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </Field>
            )}
            <Field label="Email">
              <Input
                required
                type="email"
                placeholder="you@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            {firebaseLive && (
              <Field label="Password">
                <Input
                  required
                  type="password"
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            )}

            {error && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {firebaseLive
                ? tab === 'signup'
                  ? 'Sign Up with Email'
                  : 'Sign In'
                : tab === 'signup'
                  ? 'Start Fresh Onboarding'
                  : 'Continue Locally'}
            </Button>
          </form>

          {firebaseLive && (
            <div className="space-y-2">
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => handleOAuth(signInWithGoogle)}
                loading={loading}
              >
                Continue with Google
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => handleOAuth(signInWithGitHub)}
                  loading={loading}
                >
                  GitHub
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => handleOAuth(signInWithLinkedIn)}
                  loading={loading}
                >
                  LinkedIn
                </Button>
              </div>
            </div>
          )}

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-2.5 text-[11px] uppercase tracking-wider text-slate-400">
                Or explore instantly
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => {
              startDemoMode();
              router.push('/dashboard');
            }}
          >
            <Sparkles className="h-4 w-4 text-blue-600" />
            Try Sample Profile (Aarav Sharma)
          </Button>
        </Card>

        <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
          <Badge tone="neutral">Region: {systemStatus.region}</Badge>
          <Badge tone={systemStatus.aiProvider === 'gemini' ? 'blue' : 'neutral'}>
            AI: {systemStatus.aiProvider === 'gemini' ? 'Gemini API' : 'Local Fallback'}
          </Badge>
        </div>
      </div>
    </div>
  );
}
