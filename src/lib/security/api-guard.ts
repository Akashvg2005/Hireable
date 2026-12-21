import { NextRequest, NextResponse } from 'next/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const FIREBASE_PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'hireable-5ad82';

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

interface Bucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, Bucket>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number) {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  // Opportunistic cleanup so the map stays bounded
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) {
      if (now > v.resetAt) rateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfter: 0 };
}

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'local';
}

export async function verifyFirebaseIdToken(
  req: NextRequest
): Promise<{ uid: string; email?: string } | null> {
  const header = req.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    if (!uid) return null;
    return {
      uid,
      email: typeof payload.email === 'string' ? payload.email : undefined,
    };
  } catch {
    return null;
  }
}

export interface GuardOptions {
  /** Route bucket name (e.g., 'ai-assistant', 'parse-jd') */
  bucket: string;
  /** Maximum requests per window */
  maxRequests?: number;
  /** Window size in milliseconds (default 60s) */
  windowMs?: number;
  /** Override whether auth is strictly required (defaults to production or REQUIRE_API_AUTH=true) */
  requireAuth?: boolean;
}

/**
 * Enforces Firebase ID token verification (in production / when required)
 * plus sliding-window rate limiting per UID or IP.
 * Returns a NextResponse error if blocked, or { uid } if allowed.
 */
export async function guardApiRequest(
  req: NextRequest,
  options: GuardOptions
): Promise<{ ok: true; uid: string | null } | { ok: false; response: NextResponse }> {
  const strictlyRequired =
    options.requireAuth ??
    (process.env.NODE_ENV === 'production' ||
      process.env.REQUIRE_API_AUTH === 'true');

  const authUser = await verifyFirebaseIdToken(req);

  if (strictlyRequired && !authUser) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Authentication required. Please sign in to use this endpoint.' },
        { status: 401 }
      ),
    };
  }

  const maxRequests = options.maxRequests ?? 25;
  const windowMs = options.windowMs ?? 60_000;
  const actorKey = authUser?.uid || `ip:${getClientIp(req)}`;
  const rate = checkRateLimit(`${options.bucket}:${actorKey}`, maxRequests, windowMs);

  if (!rate.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Too many requests. Please wait a moment and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfter) },
        }
      ),
    };
  }

  return { ok: true, uid: authUser?.uid ?? null };
}
