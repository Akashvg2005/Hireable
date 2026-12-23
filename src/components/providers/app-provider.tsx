'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
} from 'firebase/auth';
import type { CareerWorkspace, UserProfile } from '@shared/types';
import { getFirebaseClient, isFirebaseConfigured } from '@/lib/firebase/client';
import {
  deleteSubcollectionDoc,
  loadFirestoreWorkspace,
  loadLocalSession,
  loadLocalWorkspace,
  persistFirestoreProfile,
  saveLocalSession,
  saveLocalWorkspace,
  upsertSubcollectionDoc,
  upsertTopLevelDoc,
} from '@/lib/firebase/repository';
import { createDemoWorkspace, createEmptyWorkspace } from '@/lib/store/seed';
import { createId } from '@/lib/utils';

export type AuthMode = 'none' | 'firebase' | 'demo' | 'local';

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface SystemStatus {
  aiProvider: 'gemini' | 'fallback';
  aiModel: string;
  firebaseConfigured: boolean;
  emulatorEnabled: boolean;
  region: string;
  linkedinOAuth: boolean;
}

interface AppContextValue {
  ready: boolean;
  authMode: AuthMode;
  workspace: CareerWorkspace | null;
  systemStatus: SystemStatus;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithGitHub: () => Promise<void>;
  signInWithLinkedIn: () => Promise<void>;
  startDemoMode: () => void;
  startFreshLocal: (fullName: string, email: string) => void;
  signOut: () => Promise<void>;
  updateWorkspace: (updater: (prev: CareerWorkspace) => CareerWorkspace) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  syncSubcollection: <T extends { id?: string; skillId?: string; provider?: string }>(
    sub: string,
    item: T
  ) => void;
  removeSubcollection: (sub: string, docId: string) => void;
  syncTopLevel: <T extends { id: string }>(
    col: 'jobDescriptions' | 'matchResults',
    item: T
  ) => void;
  resetDemoData: () => void;
  deleteAccountAndData: () => Promise<void>;
  toast: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('none');
  const [workspace, setWorkspace] = useState<CareerWorkspace | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    aiProvider: 'fallback',
    aiModel: 'local-deterministic',
    firebaseConfigured: isFirebaseConfigured(),
    emulatorEnabled: process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true',
    region: process.env.NEXT_PUBLIC_FIREBASE_REGION || 'asia-south1',
    linkedinOAuth: false,
  });

  const toast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Probe server AI/Firebase configuration (non-blocking)
  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setSystemStatus({
          aiProvider: data.ai.provider,
          aiModel: data.ai.model,
          firebaseConfigured: data.firebase.configured,
          emulatorEnabled: data.firebase.emulatorEnabled,
          region: data.firebase.region,
          linkedinOAuth: Boolean(data.integrations?.linkedinOAuth),
        });
      })
      .catch(() => {});
  }, []);

  // Initialize auth state (Firebase Auth OR local preview session)
  useEffect(() => {
    const fb = getFirebaseClient();
    if (fb) {
      const unsub = onAuthStateChanged(fb.auth, async (user) => {
        if (user) {
          const ws = await loadFirestoreWorkspace(
            user.uid,
            user.email || '',
            user.displayName || 'Hireable Member'
          );
          setWorkspace(ws);
          setAuthMode('firebase');
          setReady(true);
        } else {
          // Allow falling back to existing local demo session if user chose it
          const localSession = loadLocalSession();
          const localWs = loadLocalWorkspace();
          if (localSession && localWs) {
            setWorkspace(localWs);
            setAuthMode(localSession.mode);
          } else {
            setWorkspace(null);
            setAuthMode('none');
          }
          setReady(true);
        }
      });
      return () => unsub();
    } else {
      const localSession = loadLocalSession();
      const localWs = loadLocalWorkspace();
      if (localSession && localWs) {
        setWorkspace(localWs);
        setAuthMode(localSession.mode);
      }
      setReady(true);
    }
  }, []);

  const updateWorkspace = useCallback(
    (updater: (prev: CareerWorkspace) => CareerWorkspace) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (authMode === 'demo' || authMode === 'local') {
          saveLocalWorkspace(next);
        }
        return next;
      });
    },
    [authMode]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const next: CareerWorkspace = {
          ...prev,
          profile: {
            ...prev.profile,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        };
        if (authMode === 'firebase') {
          void persistFirestoreProfile(next);
        } else {
          saveLocalWorkspace(next);
        }
        return next;
      });
    },
    [authMode]
  );

  const syncSubcollection = useCallback(
    <T extends { id?: string; skillId?: string; provider?: string }>(sub: string, item: T) => {
      if (authMode === 'firebase' && workspace) {
        void upsertSubcollectionDoc(workspace.profile.uid, sub, item);
      }
    },
    [authMode, workspace]
  );

  const removeSubcollection = useCallback(
    (sub: string, docId: string) => {
      if (authMode === 'firebase' && workspace) {
        void deleteSubcollectionDoc(workspace.profile.uid, sub, docId);
      }
    },
    [authMode, workspace]
  );

  const syncTopLevel = useCallback(
    <T extends { id: string }>(
      col: 'jobDescriptions' | 'matchResults',
      item: T
    ) => {
      if (authMode === 'firebase') {
        void upsertTopLevelDoc(col, item);
      }
    },
    [authMode]
  );

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const fb = getFirebaseClient();
    if (!fb) throw new Error('Firebase is not configured yet. Use Demo or Local Preview mode.');
    await signInWithEmailAndPassword(fb.auth, email, password);
    saveLocalSession(null);
  }, []);

  const signUpWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      const fb = getFirebaseClient();
      if (!fb) throw new Error('Firebase is not configured yet. Use Demo or Local Preview mode.');
      const cred = await createUserWithEmailAndPassword(fb.auth, email, password);
      await firebaseUpdateProfile(cred.user, { displayName: fullName });
      saveLocalSession(null);
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    const fb = getFirebaseClient();
    if (!fb) throw new Error('Firebase is not configured yet. Use Demo or Local Preview mode.');
    const provider = new GoogleAuthProvider();
    await signInWithPopup(fb.auth, provider);
    saveLocalSession(null);
  }, []);

  const signInWithGitHub = useCallback(async () => {
    const { signInWithExternalFirebaseProvider } = await import('@/lib/firebase/linking');
    await signInWithExternalFirebaseProvider('github');
    saveLocalSession(null);
  }, []);

  const signInWithLinkedIn = useCallback(async () => {
    const { signInWithExternalFirebaseProvider } = await import('@/lib/firebase/linking');
    await signInWithExternalFirebaseProvider('linkedin');
    saveLocalSession(null);
  }, []);

  const startDemoMode = useCallback(() => {
    const existing = loadLocalWorkspace();
    const ws = existing && existing.profile.isDemo ? existing : createDemoWorkspace();
    saveLocalSession({
      mode: 'demo',
      uid: ws.profile.uid,
      email: ws.profile.email,
      fullName: ws.profile.fullName,
    });
    saveLocalWorkspace(ws);
    setWorkspace(ws);
    setAuthMode('demo');
    toast('Loaded sample workspace (local preview mode).', 'success');
  }, [toast]);

  const startFreshLocal = useCallback(
    (fullName: string, email: string) => {
      const uid = `local-${Date.now().toString(36)}`;
      const ws = createEmptyWorkspace(uid, email || 'you@example.com', fullName || 'Hireable Member');
      saveLocalSession({ mode: 'local', uid, email: ws.profile.email, fullName: ws.profile.fullName });
      saveLocalWorkspace(ws);
      setWorkspace(ws);
      setAuthMode('local');
    },
    []
  );

  const signOut = useCallback(async () => {
    const fb = getFirebaseClient();
    if (fb && authMode === 'firebase') {
      await firebaseSignOut(fb.auth);
    }
    saveLocalSession(null);
    setAuthMode('none');
    setWorkspace(null);
  }, [authMode]);

  const resetDemoData = useCallback(() => {
    const fresh = createDemoWorkspace();
    saveLocalWorkspace(fresh);
    setWorkspace(fresh);
    toast('Sample workspace reset to initial state.', 'success');
  }, [toast]);

  const deleteAccountAndData = useCallback(async () => {
    const fb = getFirebaseClient();
    if (fb && authMode === 'firebase' && fb.auth.currentUser) {
      // Wipe Firestore user record via callable function in production, fallback to local signout
      try {
        const { httpsCallable } = await import('firebase/functions');
        const fn = httpsCallable(fb.functions, 'deleteUserAccountDataFn');
        await fn({});
      } catch {
        // Ignore if emulator/function not running
      }
      await firebaseSignOut(fb.auth);
    }
    saveLocalSession(null);
    saveLocalWorkspace(null);
    setWorkspace(null);
    setAuthMode('none');
    toast('All local account data cleared.', 'info');
  }, [authMode, toast]);

  return (
    <AppContext.Provider
      value={{
        ready,
        authMode,
        workspace,
        systemStatus,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signInWithGitHub,
        signInWithLinkedIn,
        startDemoMode,
        startFreshLocal,
        signOut,
        updateWorkspace,
        updateProfile,
        syncSubcollection,
        removeSubcollection,
        syncTopLevel,
        resetDemoData,
        deleteAccountAndData,
        toast,
      }}
    >
      {children}
      {/* Accessible toast notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-20 right-5 z-[60] flex flex-col gap-2 pointer-events-none no-print"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg border pointer-events-auto ${
              t.tone === 'success'
                ? 'bg-slate-900 text-white border-slate-800'
                : t.tone === 'error'
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-white text-slate-900 border-slate-200'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
