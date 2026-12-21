'use client';

import {
  GithubAuthProvider,
  GoogleAuthProvider,
  linkWithPopup,
  OAuthProvider,
  signInWithPopup,
  unlink,
} from 'firebase/auth';
import { getFirebaseClient } from './client';
import type { ExternalAccount, ExternalProvider } from '@shared/types';

export const LINKEDIN_OIDC_PROVIDER_ID =
  process.env.NEXT_PUBLIC_LINKEDIN_OIDC_PROVIDER_ID || 'oidc.linkedin';

function buildProvider(provider: Exclude<ExternalProvider, 'portfolio'>) {
  if (provider === 'google') {
    const p = new GoogleAuthProvider();
    p.addScope('email');
    p.addScope('profile');
    return { authProvider: p, providerId: 'google.com', scopes: ['email', 'profile'] };
  }
  if (provider === 'github') {
    const p = new GithubAuthProvider();
    // Minimal OAuth scope per PRD Section 7.4 (never request private repos unless explicitly needed)
    p.addScope('read:user');
    return { authProvider: p, providerId: 'github.com', scopes: ['read:user'] };
  }
  const p = new OAuthProvider(LINKEDIN_OIDC_PROVIDER_ID);
  p.addScope('openid');
  p.addScope('profile');
  p.addScope('email');
  return {
    authProvider: p,
    providerId: LINKEDIN_OIDC_PROVIDER_ID,
    scopes: ['openid', 'profile', 'email'],
  };
}

function friendlyLinkingError(err: unknown, provider: string): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return `${provider} sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method.`;
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  if (code === 'auth/credential-already-in-use') {
    return `This ${provider} account is already linked to another Hireable user.`;
  }
  if (code === 'auth/provider-already-linked') {
    return `Your ${provider} account is already linked.`;
  }
  return err instanceof Error ? err.message : `Failed to link ${provider}.`;
}

/**
 * Links Google, GitHub, or LinkedIn (custom OIDC) to the currently signed-in Firebase user.
 * Stores metadata ONLY — never persists OAuth tokens client-side.
 */
export async function linkExternalFirebaseProvider(
  provider: Exclude<ExternalProvider, 'portfolio'>
): Promise<ExternalAccount> {
  const fb = getFirebaseClient();
  if (!fb || !fb.auth.currentUser) {
    throw new Error('Sign in with Firebase Auth first to use live OAuth linking.');
  }
  const { authProvider, providerId, scopes } = buildProvider(provider);
  try {
    const cred = await linkWithPopup(fb.auth.currentUser, authProvider);
    const info = cred.user.providerData.find((d) => d.providerId === providerId);
    const now = new Date().toISOString();
    const additionalUserInfo = (cred as unknown as {
      _tokenResponse?: { screenName?: string };
    })?._tokenResponse;
    const username = additionalUserInfo?.screenName || '';

    return {
      provider,
      status: 'connected',
      method: 'firebase_oauth',
      displayName: info?.displayName || cred.user.displayName || '',
      username,
      email: info?.email || cred.user.email || '',
      profileUrl:
        provider === 'github' && username ? `https://github.com/${username}` : '',
      scopes,
      importedItemsCount: 0,
      connectedAt: now,
      lastSyncedAt: now,
      note: 'Linked via Firebase Authentication (minimal OAuth scopes).',
    };
  } catch (err) {
    throw new Error(friendlyLinkingError(err, provider));
  }
}

export async function unlinkExternalFirebaseProvider(
  provider: Exclude<ExternalProvider, 'portfolio'>
): Promise<void> {
  const fb = getFirebaseClient();
  if (!fb || !fb.auth.currentUser) return;
  const { providerId } = buildProvider(provider);
  const stillLinked = fb.auth.currentUser.providerData.some(
    (d) => d.providerId === providerId
  );
  if (!stillLinked) return;
  await unlink(fb.auth.currentUser, providerId);
}

export async function signInWithExternalFirebaseProvider(
  provider: Exclude<ExternalProvider, 'portfolio'>
) {
  const fb = getFirebaseClient();
  if (!fb) {
    throw new Error('Firebase is not configured yet. Connect Firebase or use Demo/Local mode.');
  }
  const { authProvider } = buildProvider(provider);
  try {
    await signInWithPopup(fb.auth, authProvider);
  } catch (err) {
    throw new Error(friendlyLinkingError(err, provider));
  }
}
