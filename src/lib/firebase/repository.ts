'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import type { CareerWorkspace } from '@shared/types';
import { getFirebaseClient } from './client';
import { createEmptyWorkspace } from '@/lib/store/seed';

const LOCAL_STORAGE_KEY = 'hireable.workspace.v1';
const LOCAL_SESSION_KEY = 'hireable.session.v1';

export interface LocalSession {
  mode: 'demo' | 'local';
  uid: string;
  email: string;
  fullName: string;
}

export function loadLocalSession(): LocalSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? (JSON.parse(raw) as LocalSession) : null;
  } catch {
    return null;
  }
}

export function saveLocalSession(session: LocalSession | null) {
  if (typeof window === 'undefined') return;
  if (!session) {
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
  } else {
    window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
  }
}

export function loadLocalWorkspace(): CareerWorkspace | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CareerWorkspace>;
    return {
      ...(parsed as CareerWorkspace),
      externalAccounts: parsed.externalAccounts ?? [],
      assistantMessages: parsed.assistantMessages ?? [],
      interviews: parsed.interviews ?? [],
    };
  } catch {
    return null;
  }
}

export function saveLocalWorkspace(workspace: CareerWorkspace | null) {
  if (typeof window === 'undefined') return;
  if (!workspace) {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  } else {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(workspace));
  }
}

/**
 * Loads the complete owner-scoped workspace from Firestore following PRD Section 9 paths.
 */
export async function loadFirestoreWorkspace(
  uid: string,
  fallbackEmail: string,
  fallbackName: string
): Promise<CareerWorkspace> {
  const fb = getFirebaseClient();
  if (!fb) return createEmptyWorkspace(uid, fallbackEmail, fallbackName);

  const userRef = doc(fb.db, 'users', uid);
  const userSnap = await getDoc(userRef);
  const base = createEmptyWorkspace(uid, fallbackEmail, fallbackName);

  if (!userSnap.exists()) {
    await setDoc(userRef, base.profile);
    return base;
  }

  const readSub = async <T,>(name: string): Promise<T[]> => {
    const snap = await getDocs(collection(fb.db, 'users', uid, name));
    return snap.docs.map((d) => d.data() as T);
  };

  const [
    education,
    experience,
    projects,
    certifications,
    achievements,
    userSkills,
    evidence,
    externalAccounts,
    skillEvaluations,
    prepPlans,
    practiceAttempts,
    resumes,
    assistantMessages,
    interviews,
    jdSnap,
    matchSnap,
  ] = await Promise.all([
    readSub<CareerWorkspace['education'][number]>('education'),
    readSub<CareerWorkspace['experience'][number]>('experience'),
    readSub<CareerWorkspace['projects'][number]>('projects'),
    readSub<CareerWorkspace['certifications'][number]>('certifications'),
    readSub<CareerWorkspace['achievements'][number]>('achievements'),
    readSub<CareerWorkspace['userSkills'][number]>('userSkills'),
    readSub<CareerWorkspace['evidence'][number]>('evidence'),
    readSub<CareerWorkspace['externalAccounts'][number]>('externalAccounts'),
    readSub<CareerWorkspace['skillEvaluations'][number]>('skillEvaluations'),
    readSub<CareerWorkspace['prepPlans'][number]>('prepPlans'),
    readSub<CareerWorkspace['practiceAttempts'][number]>('practiceAttempts'),
    readSub<CareerWorkspace['resumes'][number]>('resumes'),
    readSub<CareerWorkspace['assistantMessages'][number]>('assistantMessages'),
    readSub<CareerWorkspace['interviews'][number]>('interviews'),
    getDocs(query(collection(fb.db, 'jobDescriptions'), where('ownerUid', '==', uid))),
    getDocs(query(collection(fb.db, 'matchResults'), where('ownerUid', '==', uid))),
  ]);

  return {
    profile: { ...base.profile, ...(userSnap.data() as Partial<CareerWorkspace['profile']>) },
    education,
    experience,
    projects,
    certifications,
    achievements,
    userSkills,
    evidence,
    externalAccounts,
    skillEvaluations,
    jobDescriptions: jdSnap.docs.map((d) => d.data() as CareerWorkspace['jobDescriptions'][number]),
    matchResults: matchSnap.docs.map((d) => d.data() as CareerWorkspace['matchResults'][number]),
    prepPlans,
    practiceAttempts,
    resumes,
    assistantMessages: assistantMessages.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    interviews: interviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

export async function persistFirestoreProfile(workspace: CareerWorkspace) {
  const fb = getFirebaseClient();
  if (!fb) return;
  await setDoc(doc(fb.db, 'users', workspace.profile.uid), workspace.profile, { merge: true });
}

export async function upsertSubcollectionDoc<
  T extends { id?: string; skillId?: string; provider?: string }
>(uid: string, subcollection: string, item: T) {
  const fb = getFirebaseClient();
  if (!fb) return;
  const docId = item.id || item.skillId || item.provider;
  if (!docId) return;
  await setDoc(doc(fb.db, 'users', uid, subcollection, docId), item, { merge: true });
}

export async function deleteSubcollectionDoc(
  uid: string,
  subcollection: string,
  docId: string
) {
  const fb = getFirebaseClient();
  if (!fb) return;
  await deleteDoc(doc(fb.db, 'users', uid, subcollection, docId));
}

export async function upsertTopLevelDoc<T extends { id: string }>(
  collectionName: 'jobDescriptions' | 'matchResults',
  item: T
) {
  const fb = getFirebaseClient();
  if (!fb) return;
  await setDoc(doc(fb.db, collectionName, item.id), item, { merge: true });
}
