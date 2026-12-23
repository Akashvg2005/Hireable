'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '@/components/layout/app-shell';
import { Button, Card, Field, Input } from '@/components/ui/primitives';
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

  const cloudAuthReady = systemStatus.firebaseConfigured || systemStatus.emulatorEnabled;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (cloudAuthReady) {
        if (tab === 'signup') {
          await signUpWithEmail(fullName.trim() || 'Member', email.trim(), password);
          toast('Account created.', 'success');
        } else {
          await signInWithEmail(email.trim(), password);
          toast('Signed in.', 'success');
        }
      } else {
        startFreshLocal(
          fullName.trim() || email.split('@')[0] || 'Member',
          email.trim() || 'member@hireable.local'
        );
        toast('Profile started.', 'success');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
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
      setError(err instanceof Error ? err.message : 'Sign-in could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f9f9f7] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64676e] hover:text-[#141619]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
          <BrandMark />
        </div>

        <Card className="p-6 sm:p-7 space-y-5">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#141619]">
              {tab === 'signup' ? 'Create your account' : 'Sign in to Hireable'}
            </h1>
            <p className="text-xs text-[#64676e] mt-1">
              Save your profile, assessments, job matches, and resumes.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-[#f4f3ef] rounded-lg">
            {(['signup', 'signin'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                  setError('');
                }}
                className={`py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                  tab === t ? 'bg-white text-[#141619] shadow-2xs' : 'text-[#64676e] hover:text-[#141619]'
                }`}
              >
                {t === 'signup' ? 'Sign up' : 'Sign in'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === 'signup' && (
              <Field label="Full name">
                <Input
                  required
                  placeholder="Priya Nair"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </Field>
            )}
            <Field label="Email address">
              <Input
                required
                type="email"
                placeholder="you@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            {cloudAuthReady && (
              <Field label="Password">
                <Input
                  required
                  type="password"
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            )}

            {error && (
              <p className="text-xs text-[#991b1b] bg-[#fbeeed] border border-[#ecc6c4] rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {tab === 'signup' ? 'Continue' : 'Sign in'}
            </Button>
          </form>

          {cloudAuthReady && (
            <>
              <div className="relative py-0.5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#efeee9]" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-2.5 text-[11px] text-[#8c8f96]">or</span>
                </div>
              </div>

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
                <div className={systemStatus.linkedinOAuth ? 'grid grid-cols-2 gap-2' : ''}>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => handleOAuth(signInWithGitHub)}
                    loading={loading}
                  >
                    Continue with GitHub
                  </Button>
                  {systemStatus.linkedinOAuth && (
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      onClick={() => {
                        window.location.href = '/api/auth/linkedin/start';
                      }}
                    >
                      LinkedIn
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}

          <div className="pt-3 border-t border-[#efeee9] text-center">
            <button
              type="button"
              onClick={() => {
                startDemoMode();
                router.push('/dashboard');
              }}
              className="text-xs font-medium text-[#166534] hover:underline cursor-pointer"
            >
              Explore with a sample profile →
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
