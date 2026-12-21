'use client';

import { getFirebaseClient } from '@/lib/firebase/client';

/**
 * Wrapper around fetch() that automatically attaches the signed-in Firebase ID token
 * as `Authorization: Bearer <token>` for protected server routes.
 */
export async function authedFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  const fb = getFirebaseClient();
  const user = fb?.auth.currentUser;
  if (user) {
    try {
      const token = await user.getIdToken();
      headers.set('Authorization', `Bearer ${token}`);
    } catch {
      // Leave header unset; server will respond 401 if auth is strictly enforced
    }
  }
  return fetch(input, { ...init, headers });
}
